import { Refund } from "../../domain/entities/Refund";

import { RefundDocument } from "../database/models/RefundModel";

import { RefundDestination } from "../../shared/enums/RefundDestination";

// ============================================
// REFUND PERSISTENCE MAPPER
// ============================================

export class RefundPersistenceMapper {
  // ============================================
  // MONGODB DOCUMENT TO DOMAIN ENTITY
  // ============================================

  static toDomain(
    document: RefundDocument,
  ): Refund {
    return {
      refundId: document._id.toString(),

      paymentId:
        document.paymentId.toString(),

      userId:
        document.userId.toString(),

      requestId:
        document.requestId,

      // Legacy refund records without a
      // destination are treated as Razorpay refunds.

      destination:
        document.destination ??
        RefundDestination.RAZORPAY,

      // Gateway refund reference.

      razorpayRefundId:
        document.razorpayRefundId,

      // Internal wallet transaction reference.

      walletTransactionId:
        document.walletTransactionId?.toString(),

      amount:
        document.amount,

      currency:
        document.currency,

      reason:
        document.reason,

      status:
        document.status,

      requestedBy:
        document.requestedBy.toString(),

      requestedAt:
        document.requestedAt,

      processedAt:
        document.processedAt,

      failureReason:
        document.failureReason,

      createdAt:
        document.createdAt,

      updatedAt:
        document.updatedAt,
    };
  }

  // ============================================
  // DOMAIN ENTITY TO PERSISTENCE OBJECT
  // ============================================

  static toPersistence(
    refund: Refund,
  ) {
    return {
      paymentId:
        refund.paymentId,

      userId:
        refund.userId,

      requestId:
        refund.requestId,

      destination:
        refund.destination ??
        RefundDestination.RAZORPAY,

      razorpayRefundId:
        refund.razorpayRefundId,

      walletTransactionId:
        refund.walletTransactionId,

      amount:
        refund.amount,

      currency:
        refund.currency,

      reason:
        refund.reason,

      status:
        refund.status,

      requestedBy:
        refund.requestedBy,

      requestedAt:
        refund.requestedAt,

      processedAt:
        refund.processedAt,

      failureReason:
        refund.failureReason,
    };
  }
}