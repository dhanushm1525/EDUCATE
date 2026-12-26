import { StudentWallet } from "../../../domain/entities/StudentWallet";

import { StudentWalletRecharge } from "../../../domain/entities/StudentWalletRecharge";

import { StudentWalletTransaction } from "../../../domain/entities/StudentWalletTransaction";

// ============================================
// VERIFIED GATEWAY PAYMENT EVIDENCE
// ============================================

export interface StudentWalletRechargeCreditPayment {
  id: string;

  orderId: string;

  amount: number;

  currency: string;

  status: string;
}

// ============================================
// RECHARGE CREDIT TRANSACTION INPUT
// ============================================

export interface StudentWalletRechargeCreditInput {
  rechargeId: string;

  userId: string;

  payment: StudentWalletRechargeCreditPayment;
}

// ============================================
// RECHARGE CREDIT TRANSACTION RESULT
// ============================================

export interface StudentWalletRechargeCreditResult {
  recharge: StudentWalletRecharge;

  wallet: StudentWallet;

  transaction: StudentWalletTransaction;

  alreadyCredited: boolean;
}

// ============================================
// RECHARGE CREDIT TRANSACTION CONTRACT
// ============================================

export interface IStudentWalletRechargeCreditTransaction {
  execute(
    input: StudentWalletRechargeCreditInput,
  ): Promise<StudentWalletRechargeCreditResult>;
}