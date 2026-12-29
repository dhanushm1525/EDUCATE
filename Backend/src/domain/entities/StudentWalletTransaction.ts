import { StudentWalletTransactionType } from "../../shared/enums/StudentWalletTransactionType";

export interface StudentWalletTransaction {
  transactionId?: string;

  walletId: string;

  userId: string;

  // ============================================
  // TRANSACTION TYPE
  // ============================================

  type: StudentWalletTransactionType;

  // ============================================
  // TRANSACTION AMOUNT
  // ============================================

  // Always a positive integer in paise.
  amount: number;

  // Positive for credits, negative for debits.
  balanceChange: number;

  // ============================================
  // BALANCE SNAPSHOTS
  // ============================================

  balanceBefore: number;

  balanceAfter: number;

  // ============================================
  // TRANSACTION REFERENCE
  // ============================================

  referenceId: string;

  idempotencyKey: string;

  description: string;

  // ============================================
  // CURRENCY
  // ============================================

  currency: "INR";

  // ============================================
  // TIMESTAMP
  // ============================================

  createdAt: Date;
}
