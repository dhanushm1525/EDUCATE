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

import { RefundDestination } from "../../shared/enums/RefundDestination";

// ============================================
// LIVE SESSION REFUND PROCESSING SERVICE
// ============================================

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
    // HANDLE TERMINAL REFUND STATES
    // ============================================

    if (
      prepared.status !==
      RefundStatus.PROCESSING
    ) {
      return {
        refundId,

        status: prepared.status,
      };
    }

    // ============================================
    // PROCESS INTERNAL WALLET REFUND
    // ============================================

    if (
      prepared.destination ===
      RefundDestination.STUDENT_WALLET
    ) {
      return this.processWalletRefund(
        prepared.refundId,
      );
    }

    // ============================================
    // PROCESS RAZORPAY REFUND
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
        // Reuse the internal refund identity
        // for each gateway refund request.

        gatewayRefund =
          await this._refundGateway.createRefund(
            {
              refundId:
                prepared.refundId,

              razorpayPaymentId:
                prepared.razorpayPaymentId,

              amount:
                prepared.amount,
            },
          );
      }
    } catch (error: unknown) {
      // A network failure does not prove
      // that the gateway refund failed.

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
      await this._processingTransaction.recordGatewayResult(
        prepared.refundId,

        gatewayRefund,
      );

    if (
      recordedStatus ===
      RefundStatus.PROCESSED ||
      recordedStatus ===
      RefundStatus.FAILED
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
      gatewayRefund.status !==
      "processed"
    ) {
      return {
        refundId:
          prepared.refundId,

        status:
          RefundStatus.PROCESSING,
      };
    }

    // ============================================
    // FINALIZE SUCCESSFUL GATEWAY REFUND
    // ============================================

    const result =
      await this._finalizationTransaction.execute(
        {
          refundId:
            prepared.refundId,

          destination:
            RefundDestination.RAZORPAY,

          gatewayRefund,
        },
      );

    // ============================================
    // LOG GATEWAY REFUND RESULT
    // ============================================

    this._logger.info(
      "Live session Razorpay refund finalized successfully",
      {
        refundId:
          result.refundId,

        paymentId:
          result.paymentId,

        bookingId:
          result.bookingId,

        destination:
          RefundDestination.RAZORPAY,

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

  // ============================================
  // PROCESS INTERNAL WALLET REFUND
  // ============================================

  private async processWalletRefund(
    refundId: string,
  ): Promise<ProcessLiveSessionRefundResult> {
    try {
      // No external gateway refund is required.
      //
      // Wallet credit, ledger creation,
      // payment update, booking update and
      // refund completion are finalized
      // within the same database transaction.

      const result =
        await this._finalizationTransaction.execute(
          {
            refundId,

            destination:
              RefundDestination.STUDENT_WALLET,
          },
        );

      // ============================================
      // LOG WALLET REFUND RESULT
      // ============================================

      this._logger.info(
        "Live session wallet refund finalized successfully",
        {
          refundId:
            result.refundId,

          paymentId:
            result.paymentId,

          bookingId:
            result.bookingId,

          destination:
            RefundDestination.STUDENT_WALLET,

          walletTransactionId:
            result.walletTransactionId,

          alreadyProcessed:
            result.alreadyProcessed,
        },
      );

      // ============================================
      // RETURN COMPLETED REFUND
      // ============================================

      return {
        refundId:
          result.refundId,

        status:
          RefundStatus.PROCESSED,
      };
    } catch (error: unknown) {
      // Preserve the processing state when
      // finalization cannot be confirmed.
      //
      // A subsequent processing attempt can
      // safely check the existing refund.

      this._logger.error(
        "Live session wallet refund requires follow-up",
        {
          refundId,

          destination:
            RefundDestination.STUDENT_WALLET,

          error:
            error instanceof Error
              ? error.message
              : "Unknown wallet refund processing error",
        },
      );

      throw error;
    }
  }
}