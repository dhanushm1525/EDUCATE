import { Refund } from "../../domain/entities/Refund";

import { RefundResponseDTO } from "../dtos/refund/RefundResponseDTO";

import { RefundDestination } from "../../shared/enums/RefundDestination";

// ============================================
// REFUND RESPONSE MAPPER
// ============================================

export class RefundResponseMapper {
  // ============================================
  // MAP REFUND TO RESPONSE DTO
  // ============================================

  static toDTO(
    refund: Refund,
  ): RefundResponseDTO {
    if (!refund.refundId) {
      throw new Error(
        "Refund identity is missing",
      );
    }

    return {
      refundId:
        refund.refundId,

      paymentId:
        refund.paymentId,

      // Legacy refund records without a
      // destination remain Razorpay refunds.

      destination:
        refund.destination ??
        RefundDestination.RAZORPAY,

      // Wallet transaction reference is
      // available after successful credit.

      walletTransactionId:
        refund.walletTransactionId ??
        null,

      amount:
        refund.amount,

      currency:
        refund.currency,

      reason:
        refund.reason,

      status:
        refund.status,

      requestedAt:
        refund.requestedAt.toISOString(),

      processedAt:
        refund.processedAt?.toISOString() ??
        null,

      updatedAt:
        refund.updatedAt.toISOString(),
    };
  }

  // ============================================
  // MAP REFUND LIST TO RESPONSE DTO LIST
  // ============================================

  static toDTOList(
    refunds: Refund[],
  ): RefundResponseDTO[] {
    return refunds.map(
      (refund) =>
        this.toDTO(refund),
    );
  }
}