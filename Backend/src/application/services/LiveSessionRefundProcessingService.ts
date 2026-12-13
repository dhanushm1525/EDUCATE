import {
    ILiveSessionRefundProcessingService,
    ProcessLiveSessionRefundResult,
} from "../interfaces/services/ILiveSessionRefundProcessingService";

import { ILiveSessionRefundProcessingTransaction } from "../interfaces/services/ILiveSessionRefundProcessingTransaction";

import { ILiveSessionRefundFinalizationTransaction } from "../interfaces/services/ILiveSessionRefundFinalizationTransaction";

import {
    GatewayRefund,
    IPaymentRefundGateway,
} from "../interfaces/services/IPaymentRefundGateway";

import { ILogger } from "../interfaces/services/ILogger";

import { RefundStatus } from "../../shared/enums/RefundStatus";

export class LiveSessionRefundProcessingService
    implements ILiveSessionRefundProcessingService {

    constructor(

        private readonly _processingTransaction:
            ILiveSessionRefundProcessingTransaction,

        private readonly _refundGateway:
            IPaymentRefundGateway,

        private readonly _finalizationTransaction:
            ILiveSessionRefundFinalizationTransaction,

        private readonly _logger:
            ILogger,

    ) { }

    // ============================================
    // PROCESS LIVE SESSION REFUND
    // ============================================

    async process(
        refundId: string,
    ): Promise<ProcessLiveSessionRefundResult> {

        // ============================================
        // PREPARE INTERNAL REFUND
        // ============================================

        const prepared =
            await this._processingTransaction.prepare(
                refundId,
            );

        // ============================================
        // HANDLE COMPLETED OR FAILED REFUND
        // ============================================

        if (
            prepared.status !==
            RefundStatus.PROCESSING
        ) {

            return {
                refundId,

                status:
                    prepared.status,
            };
        }

        // ============================================
        // CONTACT PAYMENT GATEWAY
        // ============================================

        let gatewayRefund: GatewayRefund;

        try {

            if (prepared.razorpayRefundId) {

                // Fetch the existing refund instead
                // of creating another refund.

                gatewayRefund =
                    await this._refundGateway.fetchRefund(
                        prepared.razorpayRefundId,
                    );

            } else {

                // The internal refund identity is reused
                // for every idempotent gateway request.

                gatewayRefund =
                    await this._refundGateway.createRefund({
                        refundId:
                            prepared.refundId,

                        razorpayPaymentId:
                            prepared.razorpayPaymentId,

                        amount:
                            prepared.amount,
                    });
            }

        } catch (error: unknown) {

            // A timeout or network failure does not prove
            // that the refund failed at the gateway.

            this._logger.warn(
                "Live session refund requires follow-up",
                {
                    refundId:
                        prepared.refundId,

                    razorpayRefundId:
                        prepared.razorpayRefundId,

                    error:
                        error instanceof Error
                            ? error.message
                            : "Unknown refund gateway error",
                },
            );

            return {
                refundId:
                    prepared.refundId,

                status:
                    RefundStatus.PROCESSING,
            };
        }

        // ============================================
        // PERSIST GATEWAY REFUND RESULT
        // ============================================

        const recordedStatus =
            await this._processingTransaction
                .recordGatewayResult(
                    prepared.refundId,
                    gatewayRefund,
                );

        if (
            recordedStatus === RefundStatus.PROCESSED ||
            recordedStatus === RefundStatus.FAILED
        ) {

            return {
                refundId:
                    prepared.refundId,

                status:
                    recordedStatus,
            };
        }

        // ============================================
        // HANDLE PENDING GATEWAY REFUND
        // ============================================

        if (
            gatewayRefund.status !== "processed"
        ) {

            return {
                refundId:
                    prepared.refundId,

                status:
                    RefundStatus.PROCESSING,
            };
        }

        // ============================================
        // FINALIZE SUCCESSFUL REFUND
        // ============================================

        const result =
            await this._finalizationTransaction.execute({
                refundId:
                    prepared.refundId,

                gatewayRefund,
            });

        this._logger.info(
            "Live session refund finalized successfully",
            {
                refundId:
                    result.refundId,

                paymentId:
                    result.paymentId,

                bookingId:
                    result.bookingId,

                razorpayRefundId:
                    gatewayRefund.id,

                alreadyProcessed:
                    result.alreadyProcessed,
            },
        );

        return {
            refundId:
                result.refundId,

            status:
                RefundStatus.PROCESSED,
        };
    }
}