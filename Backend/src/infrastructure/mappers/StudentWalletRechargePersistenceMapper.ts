import { StudentWalletRecharge } from "../../domain/entities/StudentWalletRecharge";

import { StudentWalletRechargeDocument } from "../database/models/StudentWalletRechargeModel";

export class StudentWalletRechargePersistenceMapper {
  // ============================================
  // MONGODB DOCUMENT TO DOMAIN ENTITY
  // ============================================

  static toDomain(
    document: StudentWalletRechargeDocument,
  ): StudentWalletRecharge {
    return {
      rechargeId: document._id.toString(),

      userId: document.userId.toString(),

      // ============================================
      // FINANCIAL DETAILS
      // ============================================

      amount: document.amount,

      currency: document.currency,

      status: document.status,

      // ============================================
      // RECHARGE REFERENCES
      // ============================================

      requestId: document.requestId,

      receipt: document.receipt,

      razorpayOrderId: document.razorpayOrderId,

      razorpayPaymentId: document.razorpayPaymentId,

      walletTransactionId:
        document.walletTransactionId?.toString(),

      // ============================================
      // RECHARGE LIFECYCLE
      // ============================================

      gatewayRequestStartedAt:
        document.gatewayRequestStartedAt,

      orderCreatedAt: document.orderCreatedAt,

      creditedAt: document.creditedAt,

      failureReason: document.failureReason,

      // ============================================
      // AUTOMATIC RECOVERY STATE
      // ============================================

      recoveryAttemptCount:
        document.recoveryAttemptCount ?? 0,

      recoveryLastAttemptAt:
        document.recoveryLastAttemptAt,

      recoveryRetryAfter:
        document.recoveryRetryAfter,

      // ============================================
      // TIMESTAMPS
      // ============================================

      createdAt: document.createdAt,

      updatedAt: document.updatedAt,
    };
  }

  // ============================================
  // DOMAIN ENTITY TO PERSISTENCE DATA
  // ============================================

  static toPersistence(
    recharge: StudentWalletRecharge,
  ) {
    return {
      userId: recharge.userId,

      // ============================================
      // FINANCIAL DETAILS
      // ============================================

      amount: recharge.amount,

      currency: recharge.currency,

      status: recharge.status,

      // ============================================
      // RECHARGE REFERENCES
      // ============================================

      requestId: recharge.requestId,

      receipt: recharge.receipt,

      razorpayOrderId: recharge.razorpayOrderId,

      razorpayPaymentId: recharge.razorpayPaymentId,

      walletTransactionId:
        recharge.walletTransactionId,

      // ============================================
      // RECHARGE LIFECYCLE
      // ============================================

      gatewayRequestStartedAt:
        recharge.gatewayRequestStartedAt,

      orderCreatedAt: recharge.orderCreatedAt,

      creditedAt: recharge.creditedAt,

      failureReason: recharge.failureReason,

      // ============================================
      // AUTOMATIC RECOVERY STATE
      // ============================================

      recoveryAttemptCount:
        recharge.recoveryAttemptCount ?? 0,

      recoveryLastAttemptAt:
        recharge.recoveryLastAttemptAt,

      recoveryRetryAfter:
        recharge.recoveryRetryAfter,
    };
  }
}