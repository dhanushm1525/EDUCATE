import { Refund } from "../../domain/entities/Refund";

import { RefundResponseDTO } from "../dtos/refund/RefundResponseDTO";

export class RefundResponseMapper {
  static toDTO(refund: Refund): RefundResponseDTO {
    if (!refund.refundId) {
      throw new Error("Refund identity is missing");
    }

    return {
      refundId: refund.refundId,

      paymentId: refund.paymentId,

      amount: refund.amount,

      currency: refund.currency,

      reason: refund.reason,

      status: refund.status,

      requestedAt: refund.requestedAt.toISOString(),

      processedAt: refund.processedAt?.toISOString() ?? null,

      updatedAt: refund.updatedAt.toISOString(),
    };
  }

  static toDTOList(refunds: Refund[]): RefundResponseDTO[] {
    return refunds.map((refund) => this.toDTO(refund));
  }
}
