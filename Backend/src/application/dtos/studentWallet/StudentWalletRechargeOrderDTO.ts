import { StudentWalletRechargeStatus } from "../../../shared/enums/StudentWalletRechargeStatus";

// ============================================
// CREATE RECHARGE ORDER INPUT
// ============================================

export interface CreateStudentWalletRechargeOrderInput {
  userId: string;

  amount: number;

  requestId: string;
}

// ============================================
// RECHARGE CHECKOUT RESPONSE
// ============================================

export interface StudentWalletRechargeCheckoutDTO {
  rechargeId: string;

  requestId: string;

  status: StudentWalletRechargeStatus.ORDER_CREATED;

  razorpayOrderId: string;

  razorpayKeyId: string;

  amount: number;

  currency: "INR";
}

// ============================================
// ALREADY CREDITED RECHARGE RESPONSE
// ============================================

export interface StudentWalletRechargeCreditedDTO {
  rechargeId: string;

  requestId: string;

  status: StudentWalletRechargeStatus.CREDITED;

  walletTransactionId: string;

  amount: number;

  currency: "INR";

  creditedAt: string;
}

// ============================================
// CREATE RECHARGE ORDER RESPONSE
// ============================================

export type StudentWalletRechargeOrderResponseDTO =
  | StudentWalletRechargeCheckoutDTO
  | StudentWalletRechargeCreditedDTO;