import mongoose from "mongoose";

import {
    GatewayRefund,
    IPaymentRefundGateway,
} from "../../application/interfaces/services/IPaymentRefundGateway";

import { IPaymentReconciliationGateway } from "../../application/interfaces/services/IPaymentReconciliationGateway";

import { ILogger } from "../../application/interfaces/services/ILogger";

import { PaymentStatus } from "../../domain/entities/Payment";

import { PaymentMethod } from "../../shared/enums/PaymentMethod";

import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";

import { RefundStatus } from "../../shared/enums/RefundStatus";

import { RefundDestination } from "../../shared/enums/RefundDestination";

import { RefundModel } from "../database/models/RefundModel";

import { PaymentModel } from "../database/models/PaymentModel";

// ============================================
// SUBSCRIPTION REFUND RECOVERY WORKER
// ============================================

export class SubscriptionRefundRecoveryWorker {
    private readonly _intervalMs = 30_000;

    private readonly _batchSize = 10;

    private _timer?: ReturnType<typeof setInterval>;

    private _running?: Promise<void>;

    constructor(
        private readonly _refundGateway: IPaymentRefundGateway,

        private readonly _paymentGateway: IPaymentReconciliationGateway,

        private readonly _logger: ILogger,
    ) { }

    // ============================================
    // START WORKER
    // ============================================

    start(): void {
        if (this._timer) {
            return;
        }

        this._timer = setInterval(() => {
            this.tick();
        }, this._intervalMs);

        this.tick();

        this._logger.info(
            "Subscription refund recovery worker started",
            {
                intervalMs: this._intervalMs,

                batchSize: this._batchSize,
            },
        );
    }

    // ============================================
    // STOP WORKER
    // ============================================

    async stop(): Promise<void> {
        if (this._timer) {
            clearInterval(this._timer);

            this._timer = undefined;
        }

        await this._running;
    }

    // ============================================
    // PREVENT OVERLAPPING WORKER EXECUTIONS
    // ============================================

    private tick(): void {
        if (this._running) {
            return;
        }

        this._running = this.processPendingRefunds()
            .catch((error: unknown) => {
                this._logger.error(
                    "Subscription refund recovery failed",
                    {
                        error:
                            error instanceof Error
                                ? error.message
                                : "Unknown refund recovery error",
                    },
                );
            })
            .finally(() => {
                this._running = undefined;
            });
    }

    // ============================================
    // FIND PENDING SUBSCRIPTION REFUNDS
    // ============================================

    private async processPendingRefunds(): Promise<void> {
        const refunds = await RefundModel.find({
            requestId: {
                $regex: "^subscription_abandoned_",
            },

            destination: RefundDestination.RAZORPAY,

            status: {
                $in: [
                    RefundStatus.REQUESTED,
                    RefundStatus.PROCESSING,
                ],
            },
        })
            .sort({
                updatedAt: 1,

                _id: 1,
            })
            .limit(this._batchSize)
            .exec();

        for (const refund of refunds) {
            const refundId = String(refund._id);

            try {
                await this.processRefund(refundId);
            } catch (error: unknown) {
                const message =
                    error instanceof Error
                        ? error.message
                        : "Unknown subscription refund error";

                this._logger.warn(
                    "Subscription refund requires follow-up",
                    {
                        refundId,

                        error: message,
                    },
                );

                await RefundModel.updateOne(
                    {
                        _id: refundId,

                        status: {
                            $in: [
                                RefundStatus.REQUESTED,
                                RefundStatus.PROCESSING,
                            ],
                        },
                    },
                    {
                        $set: {
                            failureReason: message.slice(0, 1000),
                        },
                    },
                ).exec();
            }
        }
    }

    // ============================================
    // PROCESS INDIVIDUAL REFUND
    // ============================================

    private async processRefund(
        refundId: string,
    ): Promise<void> {
        const refund = await RefundModel.findOne({
            _id: refundId,

            requestId: {
                $regex: "^subscription_abandoned_",
            },

            destination: RefundDestination.RAZORPAY,

            status: {
                $in: [
                    RefundStatus.REQUESTED,
                    RefundStatus.PROCESSING,
                ],
            },
        }).exec();

        if (!refund) {
            return;
        }

        // ============================================
        // FIND ABANDONED SUBSCRIPTION PAYMENT
        // ============================================

        const payment = await PaymentModel.findOne({
            _id: refund.paymentId,

            userId: refund.userId,

            sourceType: RevenueSourceType.SUBSCRIPTION,

            status: PaymentStatus.ABANDONED,
        }).exec();

        if (
            !payment ||
            payment.paymentMethod === PaymentMethod.WALLET ||
            !payment.razorpayOrderId ||
            !payment.razorpayPaymentId ||
            payment.amount !== refund.amount ||
            payment.currency !== "INR" ||
            refund.currency !== "INR" ||
            !Number.isSafeInteger(refund.amount) ||
            refund.amount <= 0
        ) {
            throw new Error(
                "Invalid abandoned subscription refund details",
            );
        }

        if (
            refund.requestId !==
            `subscription_abandoned_${String(payment._id)}`
        ) {
            throw new Error(
                "Invalid subscription refund request identity",
            );
        }

        const razorpayPaymentId =
            payment.razorpayPaymentId;

        // ============================================
        // VERIFY CAPTURE BEFORE FIRST REFUND REQUEST
        // ============================================

        if (refund.status === RefundStatus.REQUESTED) {
            const attempts =
                await this._paymentGateway.fetchOrderPayments(
                    payment.razorpayOrderId,
                );

            const capturedPayment = attempts.find(
                (attempt) =>
                    attempt.id === razorpayPaymentId,
            );

            if (
                !capturedPayment ||
                capturedPayment.order_id !==
                payment.razorpayOrderId ||
                capturedPayment.amount !== refund.amount ||
                capturedPayment.currency !== "INR" ||
                capturedPayment.status !== "captured" ||
                capturedPayment.captured !== true ||
                capturedPayment.amountRefunded !== 0 ||
                capturedPayment.refundStatus !== null
            ) {
                throw new Error(
                    "Subscription payment requires gateway reconciliation",
                );
            }

            // ============================================
            // CLAIM REFUND BEFORE EXTERNAL REQUEST
            // ============================================

            const claimed = await RefundModel.updateOne(
                {
                    _id: refund._id,

                    status: RefundStatus.REQUESTED,
                },
                {
                    $set: {
                        status: RefundStatus.PROCESSING,
                    },

                    $unset: {
                        failureReason: 1,
                    },
                },
            ).exec();

            if (claimed.matchedCount !== 1) {
                return;
            }
        }

        // ============================================
        // CREATE OR FETCH RAZORPAY REFUND
        // ============================================

        let gatewayRefund: GatewayRefund;

        if (refund.razorpayRefundId) {
            gatewayRefund =
                await this._refundGateway.fetchRefund(
                    refund.razorpayRefundId,
                );
        } else {
            gatewayRefund =
                await this._refundGateway.createRefund({
                    refundId,

                    razorpayPaymentId,

                    amount: refund.amount,
                });
        }

        // ============================================
        // VALIDATE GATEWAY REFUND RESPONSE
        // ============================================

        if (
            !/^rfnd_[a-zA-Z0-9]+$/.test(gatewayRefund.id) ||
            gatewayRefund.paymentId !== razorpayPaymentId ||
            gatewayRefund.amount !== refund.amount ||
            gatewayRefund.currency !== "INR" ||
            gatewayRefund.receipt !==
            `ls_refund_${refundId.toLowerCase()}` ||
            (
                refund.razorpayRefundId &&
                refund.razorpayRefundId !== gatewayRefund.id
            )
        ) {
            throw new Error(
                "Subscription refund response does not match request",
            );
        }

        // ============================================
        // RECORD GATEWAY REFUND REFERENCE
        // ============================================

        const recorded = await RefundModel.updateOne(
            {
                _id: refund._id,

                status: RefundStatus.PROCESSING,

                $or: [
                    {
                        razorpayRefundId: {
                            $exists: false,
                        },
                    },
                    {
                        razorpayRefundId: gatewayRefund.id,
                    },
                ],
            },
            {
                $set: {
                    razorpayRefundId: gatewayRefund.id,
                },

                $unset: {
                    failureReason: 1,
                },
            },
            {
                runValidators: true,
            },
        ).exec();

        if (recorded.matchedCount !== 1) {
            return;
        }

        // ============================================
        // HANDLE DEFINITIVE GATEWAY FAILURE
        // ============================================

        if (gatewayRefund.status === "failed") {
            await RefundModel.updateOne(
                {
                    _id: refund._id,

                    status: RefundStatus.PROCESSING,

                    razorpayRefundId: gatewayRefund.id,
                },
                {
                    $set: {
                        status: RefundStatus.FAILED,

                        failureReason:
                            "Razorpay reported refund failure",
                    },
                },
                {
                    runValidators: true,
                },
            ).exec();

            return;
        }

        // ============================================
        // WAIT FOR PENDING REFUND
        // ============================================

        if (gatewayRefund.status !== "processed") {
            return;
        }

        // ============================================
        // FINALIZE SUCCESSFUL REFUND ATOMICALLY
        // ============================================

        await this.finalizeRefund(
            refundId,

            String(payment._id),

            razorpayPaymentId,

            gatewayRefund,
        );
    }

    // ============================================
    // FINALIZE SUBSCRIPTION REFUND
    // ============================================

    private async finalizeRefund(
        refundId: string,

        paymentId: string,

        razorpayPaymentId: string,

        gatewayRefund: GatewayRefund,
    ): Promise<void> {
        const session = await mongoose.startSession();

        try {
            await session.withTransaction(async () => {
                const refundResult = await RefundModel.updateOne(
                    {
                        _id: refundId,

                        paymentId,

                        amount: gatewayRefund.amount,

                        status: RefundStatus.PROCESSING,

                        razorpayRefundId: gatewayRefund.id,
                    },
                    {
                        $set: {
                            status: RefundStatus.PROCESSED,

                            processedAt: new Date(),
                        },

                        $unset: {
                            failureReason: 1,
                        },
                    },
                    {
                        session,

                        runValidators: true,
                    },
                ).exec();

                if (refundResult.matchedCount !== 1) {
                    return;
                }

                // ============================================
                // MARK PAYMENT AS REFUNDED
                // ============================================

                const paymentResult = await PaymentModel.updateOne(
                    {
                        _id: paymentId,

                        sourceType: RevenueSourceType.SUBSCRIPTION,

                        status: PaymentStatus.ABANDONED,

                        razorpayPaymentId,

                        amount: gatewayRefund.amount,
                    },
                    {
                        $set: {
                            status: PaymentStatus.REFUNDED,
                        },

                        $unset: {
                            failureReason: 1,

                            nextAbandonedReconciliationAt: 1,
                        },
                    },
                    {
                        session,

                        runValidators: true,
                    },
                ).exec();

                if (paymentResult.matchedCount !== 1) {
                    throw new Error(
                        "Unable to finalize subscription payment refund",
                    );
                }

                // No subscription update is required.
                // The abandoned payment never activated premium.
            });
        } finally {
            await session.endSession();
        }
    }
}