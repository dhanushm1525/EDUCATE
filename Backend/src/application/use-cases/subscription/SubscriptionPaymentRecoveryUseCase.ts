import {
    ISubscriptionPaymentRecoveryUseCase,
    SubscriptionPaymentHistoryResult,
    RefreshSubscriptionPaymentResult,
} from "../../interfaces/subscription/ISubscriptionPaymentRecoveryUseCase";

import {
    IPaymentReconciliationGateway,
    RazorpayReconciliationPayment,
} from "../../interfaces/services/IPaymentReconciliationGateway";

import { ISubscriptionPurchaseTransaction } from "../../interfaces/services/ISubscriptionPurchaseTransaction";

import { ILogger } from "../../interfaces/services/ILogger";

import { IPaymentRepository } from "../../../domain/repositories/paymentRepositories/IPaymentRepository";

import {
    PaymentStatus,
    RazorpaySubscriptionPayment,
} from "../../../domain/entities/Payment";

import { RevenueSourceType } from "../../../shared/enums/RevenueSourceType";

import { PaymentMethod } from "../../../shared/enums/PaymentMethod";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

// ============================================
// RESOLVED LOCAL SUBSCRIPTION PAYMENT
// ============================================

type LocalSubscriptionPayment = RazorpaySubscriptionPayment & {
    paymentId: string;
};

// ============================================
// PAYMENT INVESTIGATION OUTCOME
// ============================================

type PaymentInvestigationOutcome =
    | {
        status: "unpaid";
    }
    | {
        status: "captured";

        capturedPayment: RazorpayReconciliationPayment;
    }
    | {
        status: "unresolved";
    };

// ============================================
// SUBSCRIPTION PAYMENT RECOVERY USE CASE
// ============================================

export class SubscriptionPaymentRecoveryUseCase
    implements ISubscriptionPaymentRecoveryUseCase {
    constructor(
        private readonly _paymentRepository: IPaymentRepository,

        private readonly _paymentGateway: IPaymentReconciliationGateway,

        private readonly _subscriptionPurchaseTransaction: ISubscriptionPurchaseTransaction,

        private readonly _logger: ILogger,
    ) { }

    // ============================================
    // LIST SUBSCRIPTION PAYMENT HISTORY
    // ============================================

    async list(
        userId: string,

        page: number,

        limit: number,
    ): Promise<SubscriptionPaymentHistoryResult> {
        if (
            !Number.isSafeInteger(page) ||
            page < 1 ||
            page > 100_000 ||
            !Number.isSafeInteger(limit) ||
            limit < 1 ||
            limit > 100
        ) {
            throw new AppError(
                "Invalid payment history pagination",

                HttpStatusCode.BAD_REQUEST,
            );
        }

        const result =
            await this._paymentRepository.findSubscriptionPaymentsByUserId(
                userId,

                page,

                limit,
            );

        const payments = result.payments.map((payment) => {
            if (!payment.paymentId) {
                throw new Error("Subscription payment ID is missing");
            }

            return {
                paymentId: payment.paymentId,

                planId: payment.sourceId,

                billingPeriod: payment.subscriptionBillingPeriod,

                paymentMethod: payment.paymentMethod ?? PaymentMethod.RAZORPAY,

                amount: payment.amount,

                currency: payment.currency,

                status: payment.status,

                requiresRefundReconciliation:
                    payment.status === PaymentStatus.ABANDONED &&
                    Boolean(payment.razorpayPaymentId),

                paidAt: payment.paidAt,

                createdAt: payment.createdAt,
            };
        });

        return {
            payments,

            pagination: {
                page,

                limit,

                total: result.total,

                totalPages: Math.ceil(result.total / limit),
            },
        };
    }

    // ============================================
    // REFRESH SUBSCRIPTION PAYMENT
    // ============================================

    async refresh(
        userId: string,

        paymentId: string,
    ): Promise<RefreshSubscriptionPaymentResult> {
        const payment = await this.getLocalPayment(
            userId,

            paymentId,
        );

        // ============================================
        // HANDLE TERMINAL PAYMENT STATES
        // ============================================

        if (payment.status === PaymentStatus.PAID) {
            return this.createResult(paymentId, "paid");
        }

        if (payment.status === PaymentStatus.REFUNDED) {
            return this.createResult(paymentId, "refunded");
        }

        if (
            payment.status !== PaymentStatus.CREATED &&
            payment.status !== PaymentStatus.PROCESSING &&
            payment.status !== PaymentStatus.ABANDONED
        ) {
            return this.createResult(paymentId, "unresolved");
        }

        // ============================================
        // INVESTIGATE GATEWAY PAYMENT
        // ============================================

        const investigation = await this.investigate(payment);

        if (investigation.status === "unresolved") {
            return this.createResult(paymentId, "unresolved");
        }

        if (investigation.status === "unpaid") {
            return this.createResult(
                paymentId,

                payment.status === PaymentStatus.ABANDONED
                    ? "cancelled"
                    : "pending",
            );
        }

        return this.completeCapturedPayment(
            payment,

            investigation.capturedPayment,
        );
    }

    // ============================================
    // CANCEL SUBSCRIPTION CHECKOUT
    // ============================================

    async cancel(
        userId: string,

        paymentId: string,
    ): Promise<RefreshSubscriptionPaymentResult> {
        const payment = await this.getLocalPayment(
            userId,

            paymentId,
        );

        // ============================================
        // HANDLE TERMINAL PAYMENT STATES
        // ============================================

        if (payment.status === PaymentStatus.PAID) {
            return this.createResult(paymentId, "paid");
        }

        if (payment.status === PaymentStatus.REFUNDED) {
            return this.createResult(paymentId, "refunded");
        }

        if (payment.status === PaymentStatus.ABANDONED) {
            return this.createResult(
                paymentId,

                payment.razorpayPaymentId
                    ? "unresolved"
                    : "cancelled",
            );
        }

        if (
            payment.status !== PaymentStatus.CREATED &&
            payment.status !== PaymentStatus.PROCESSING
        ) {
            return this.createResult(paymentId, "unresolved");
        }

        // ============================================
        // INVESTIGATE BEFORE CANCELLATION
        // ============================================

        const investigation = await this.investigate(payment);

        if (investigation.status === "unresolved") {
            return this.createResult(paymentId, "unresolved");
        }

        // A captured payment must not be treated
        // as an unpaid cancelled checkout.

        if (investigation.status === "captured") {
            return this.completeCapturedPayment(
                payment,

                investigation.capturedPayment,
            );
        }

        // ============================================
        // MARK UNPAID PAYMENT AS ABANDONED
        // ============================================

        const cancelled =
            await this._paymentRepository.abandonSubscriptionPayment(
                payment.userId,

                payment.paymentId,
            );

        if (cancelled) {
            return this.createResult(paymentId, "cancelled");
        }

        // ============================================
        // HANDLE CONCURRENT PAYMENT COMPLETION
        // ============================================

        const latestPayment = await this.getLocalPayment(
            userId,

            paymentId,
        );

        if (latestPayment.status === PaymentStatus.PAID) {
            return this.createResult(paymentId, "paid");
        }

        if (latestPayment.status === PaymentStatus.REFUNDED) {
            return this.createResult(paymentId, "refunded");
        }

        if (
            latestPayment.status === PaymentStatus.ABANDONED &&
            !latestPayment.razorpayPaymentId
        ) {
            return this.createResult(paymentId, "cancelled");
        }

        return this.createResult(paymentId, "unresolved");
    }

    // ============================================
    // SAFELY INVESTIGATE GATEWAY PAYMENT
    // ============================================

    private async investigate(
        payment: LocalSubscriptionPayment,
    ): Promise<PaymentInvestigationOutcome> {
        try {
            return await this.investigateGatewayPayment(payment);
        } catch (error: unknown) {
            // Razorpay may throw a plain object instead
            // of a standard JavaScript Error instance.

            const details =
                typeof error === "object" && error !== null
                    ? (error as Record<string, unknown>)
                    : null;

            const gatewayError =
                details &&
                    typeof details.error === "object" &&
                    details.error !== null
                    ? (details.error as Record<string, unknown>)
                    : null;

            // ============================================
            // LOG GATEWAY INVESTIGATION FAILURE
            // ============================================

            this._logger.warn(
                "Subscription payment investigation failed",

                {
                    paymentId: payment.paymentId,

                    razorpayOrderId: payment.razorpayOrderId,

                    gatewayStatusCode:
                        typeof details?.statusCode === "number"
                            ? details.statusCode
                            : undefined,

                    gatewayErrorCode:
                        typeof gatewayError?.code === "string" &&
                            /^[a-zA-Z0-9_-]{1,100}$/.test(gatewayError.code)
                            ? gatewayError.code
                            : undefined,

                    gatewayErrorReason:
                        typeof gatewayError?.reason === "string" &&
                            /^[a-zA-Z0-9_-]{1,100}$/.test(gatewayError.reason)
                            ? gatewayError.reason
                            : undefined,

                    errorMessage:
                        error instanceof Error
                            ? error.message
                            : "Gateway investigation request failed",
                },
            );

            // A failed gateway request does not prove
            // that the payment was not captured.
            //
            // Preserve the existing payment state.

            return {
                status: "unresolved",
            };
        }
    }

    // ============================================
    // INVESTIGATE RAZORPAY PAYMENT
    // ============================================

    private async investigateGatewayPayment(
        payment: LocalSubscriptionPayment,
    ): Promise<PaymentInvestigationOutcome> {
        const order = await this._paymentGateway.fetchOrder(
            payment.razorpayOrderId,
        );

        // ============================================
        // VALIDATE INITIAL GATEWAY ORDER
        // ============================================

        if (
            order.id !== payment.razorpayOrderId ||
            order.amount !== payment.amount ||
            order.currency !== payment.currency
        ) {
            return {
                status: "unresolved",
            };
        }

        // Always investigate existing payment attempts.
        // An order with zero paid amount may still
        // contain an authorized payment.

        const attempts =
            await this._paymentGateway.fetchOrderPayments(
                payment.razorpayOrderId,
            );

        // ============================================
        // RECHECK ORDER SNAPSHOT
        // ============================================

        const latestOrder = await this._paymentGateway.fetchOrder(
            payment.razorpayOrderId,
        );

        if (
            latestOrder.id !== order.id ||
            latestOrder.amount !== order.amount ||
            latestOrder.currency !== order.currency ||
            latestOrder.receipt !== order.receipt ||
            latestOrder.status !== order.status ||
            latestOrder.amountPaid !== order.amountPaid ||
            latestOrder.amountDue !== order.amountDue
        ) {
            return {
                status: "unresolved",
            };
        }

        // ============================================
        // VALIDATE PAYMENT ATTEMPTS
        // ============================================

        const paymentIds = new Set<string>();

        for (const attempt of attempts) {
            if (
                typeof attempt.id !== "string" ||
                !/^pay_[a-zA-Z0-9]+$/.test(attempt.id) ||
                attempt.order_id !== payment.razorpayOrderId ||
                attempt.amount !== payment.amount ||
                attempt.currency !== payment.currency ||
                paymentIds.has(attempt.id)
            ) {
                return {
                    status: "unresolved",
                };
            }

            paymentIds.add(attempt.id);
        }

        // ============================================
        // CHECK FAILED ATTEMPTS
        // ============================================

        const isFailedAttempt = (
            attempt: RazorpayReconciliationPayment,
        ): boolean => {
            return (
                attempt.status === "failed" &&
                attempt.captured === false &&
                (
                    attempt.amountRefunded === 0 ||
                    attempt.amountRefunded === null
                ) &&
                attempt.refundStatus === null
            );
        };

        // ============================================
        // CHECK UNPAID ORDER
        // ============================================

        if (
            latestOrder.amountPaid === 0 &&
            latestOrder.amountDue === payment.amount &&
            !payment.razorpayPaymentId
        ) {
            // Checkout closed without any payment attempt.

            if (
                latestOrder.status === "created" &&
                attempts.length === 0
            ) {
                return {
                    status: "unpaid",
                };
            }

            // Checkout attempted, but every attempt failed.

            if (
                latestOrder.status === "attempted" &&
                attempts.length > 0 &&
                attempts.every(isFailedAttempt)
            ) {
                return {
                    status: "unpaid",
                };
            }
        }

        // ============================================
        // CHECK CAPTURED PAYMENT
        // ============================================

        const capturedPayments = attempts.filter(
            (attempt) =>
                attempt.status === "captured" &&
                attempt.captured === true,
        );

        if (
            latestOrder.status === "paid" &&
            latestOrder.amountPaid === payment.amount &&
            latestOrder.amountDue === 0 &&
            capturedPayments.length === 1
        ) {
            const capturedPayment = capturedPayments[0];

            const otherAttemptsAreFailed = attempts.every(
                (attempt) =>
                    attempt.id === capturedPayment.id ||
                    isFailedAttempt(attempt),
            );

            if (
                capturedPayment.amountRefunded === 0 &&
                capturedPayment.refundStatus === null &&
                otherAttemptsAreFailed &&
                (
                    !payment.razorpayPaymentId ||
                    payment.razorpayPaymentId === capturedPayment.id
                )
            ) {
                return {
                    status: "captured",

                    capturedPayment,
                };
            }
        }

        // ============================================
        // PAYMENT STATE CANNOT BE CONFIRMED
        // ============================================

        return {
            status: "unresolved",
        };
    }

    // ============================================
    // COMPLETE CAPTURED SUBSCRIPTION PAYMENT
    // ============================================

    private async completeCapturedPayment(
        payment: LocalSubscriptionPayment,

        capturedPayment: RazorpayReconciliationPayment,
    ): Promise<RefreshSubscriptionPaymentResult> {
        try {
            const result =
                await this._subscriptionPurchaseTransaction.confirmRazorpay({
                    paymentRecordId: payment.paymentId,

                    userId: payment.userId,

                    capturedPayment,
                });

            return {
                paymentId: payment.paymentId,

                status: "paid",

                recovered: !result.alreadyCompleted,
            };
        } catch (error: unknown) {
            // ============================================
            // HANDLE CAPTURE AFTER CHECKOUT CANCELLATION
            // ============================================

            const recorded =
                await this._paymentRepository.recordAbandonedCapture(
                    payment.paymentId,

                    capturedPayment.id,
                );

            if (recorded) {
                return this.createResult(
                    payment.paymentId,

                    "unresolved",
                );
            }

            // ============================================
            // CHECK CONCURRENT REFUND COMPLETION
            // ============================================

            const latestPayment = await this.getLocalPayment(
                payment.userId,

                payment.paymentId,
            );

            if (
                latestPayment.status === PaymentStatus.REFUNDED &&
                latestPayment.razorpayPaymentId === capturedPayment.id
            ) {
                return this.createResult(
                    payment.paymentId,

                    "refunded",
                );
            }

            throw error;
        }
    }

    // ============================================
    // FIND AND VALIDATE LOCAL PAYMENT
    // ============================================

    private async getLocalPayment(
        userId: string,

        paymentId: string,
    ): Promise<LocalSubscriptionPayment> {
        if (
            typeof paymentId !== "string" ||
            !/^[a-f\d]{24}$/i.test(paymentId)
        ) {
            throw new AppError(
                "Invalid subscription payment ID",

                HttpStatusCode.BAD_REQUEST,
            );
        }

        const payment = await this._paymentRepository.findById(
            paymentId,
        );

        if (!payment || !payment.paymentId) {
            throw new AppError(
                "Subscription payment not found",

                HttpStatusCode.NOT_FOUND,
            );
        }

        // ============================================
        // VERIFY PAYMENT OWNERSHIP
        // ============================================

        if (payment.userId !== userId.toLowerCase()) {
            throw new AppError(
                "Unauthorized subscription payment",

                HttpStatusCode.FORBIDDEN,
            );
        }

        // ============================================
        // VERIFY PAYMENT SOURCE AND METHOD
        // ============================================

        if (
            payment.sourceType !== RevenueSourceType.SUBSCRIPTION ||
            payment.paymentMethod === PaymentMethod.WALLET ||
            !payment.razorpayOrderId
        ) {
            throw new AppError(
                "Payment is not a Razorpay subscription purchase",

                HttpStatusCode.CONFLICT,
            );
        }

        return {
            ...payment,

            paymentId: payment.paymentId,
        };
    }

    // ============================================
    // CREATE RECOVERY RESULT
    // ============================================

    private createResult(
        paymentId: string,

        status: RefreshSubscriptionPaymentResult["status"],
    ): RefreshSubscriptionPaymentResult {
        return {
            paymentId,

            status,

            recovered: false,
        };
    }
}