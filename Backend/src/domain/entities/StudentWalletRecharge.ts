import { StudentWalletRechargeStatus } from "../../shared/enums/StudentWalletRechargeStatus";

export interface StudentWalletRecharge {
  rechargeId?: string;

  userId: string;

  // ============================================
  // RECHARGE FINANCIAL DETAILS
  // ============================================

  // Amount stored as a positive integer in paise.

  amount: number;

  currency: "INR";

  status: StudentWalletRechargeStatus;

  // ============================================
  // IDEMPOTENCY AND ORDER IDENTIFICATION
  // ============================================

  requestId: string;

  receipt: string;

  // ============================================
  // RAZORPAY PAYMENT REFERENCES
  // ============================================

  razorpayOrderId?: string;

  razorpayPaymentId?: string;

  // ============================================
  // WALLET TRANSACTION REFERENCE
  // ============================================

  walletTransactionId?: string;

  // ============================================
  // RECHARGE LIFECYCLE
  // ============================================

  gatewayRequestStartedAt?: Date;

  orderCreatedAt?: Date;

  creditedAt?: Date;

  failureReason?: string;

  // ============================================
  // AUTOMATIC RECOVERY STATE
  // ============================================

  recoveryAttemptCount?: number;

  recoveryLastAttemptAt?: Date;

  recoveryRetryAfter?: Date;

  // ============================================
  // TIMESTAMPS
  // ============================================

  createdAt: Date;

  updatedAt: Date;
}
