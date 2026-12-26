import { StudentWalletTransaction } from "../../../domain/entities/StudentWalletTransaction";

import { WalletTransaction } from "../../../domain/entities/WalletTransaction";

import { WalletPurchaseAllocation } from "../../../domain/policies/WalletPurchasePolicy";

import { StudentWalletTransactionType } from "../../../shared/enums/StudentWalletTransactionType";

// ============================================
// SUPPORTED UNIFIED WALLET PURCHASE TYPES
// ============================================

export type UnifiedWalletPurchaseType =
  | StudentWalletTransactionType.COURSE_PURCHASE
  | StudentWalletTransactionType.LIVE_SESSION_PURCHASE
  | StudentWalletTransactionType.SUBSCRIPTION_PURCHASE;

// ============================================
// UNIFIED WALLET PURCHASE INPUT
// ============================================

export interface UnifiedWalletPurchaseInput {
  // Authenticated learner identity.
  userId: string;

  // Supported platform purchase type.
  type: UnifiedWalletPurchaseType;

  // Full server-calculated purchase amount in paise.
  amount: number;

  // Internal payment record ID.
  referenceId: string;

  // Description displayed in wallet history.
  description: string;
}

// ============================================
// UNIFIED WALLET PURCHASE RESULT
// ============================================

export interface UnifiedWalletPurchaseResult {
  // Distribution of the purchase amount.
  allocation: WalletPurchaseAllocation;

  // Recharge/refund wallet ledger entry.
  studentWalletTransaction:
    StudentWalletTransaction | null;

  // Teacher earnings wallet ledger entry.
  teacherWalletTransaction:
    WalletTransaction | null;
}

// ============================================
// UNIFIED WALLET PURCHASE TRANSACTION CONTRACT
// ============================================

export interface IUnifiedWalletPurchaseTransaction<TContext> {
  execute(
    input: UnifiedWalletPurchaseInput,

    context: TContext,
  ): Promise<UnifiedWalletPurchaseResult>;
}