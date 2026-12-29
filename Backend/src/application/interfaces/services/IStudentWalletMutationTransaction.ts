import { StudentWallet } from "../../../domain/entities/StudentWallet";

import { StudentWalletTransaction } from "../../../domain/entities/StudentWalletTransaction";

import { StudentWalletTransactionType } from "../../../shared/enums/StudentWalletTransactionType";

// ============================================
// WALLET MUTATION INPUT
// ============================================

export interface StudentWalletMutationInput {
  userId: string;

  type: StudentWalletTransactionType;

  // Positive integer amount in paise.
  amount: number;

  // ID of the verified recharge, refund,
  // purchase or reversal record.
  referenceId: string;

  description: string;
}

// ============================================
// WALLET MUTATION RESULT
// ============================================

export interface StudentWalletMutationResult {
  wallet: StudentWallet;

  transaction: StudentWalletTransaction;

  alreadyApplied: boolean;
}

// ============================================
// WALLET MUTATION TRANSACTION CONTRACT
// ============================================

export interface IStudentWalletMutationTransaction<TContext> {
  execute(
    input: StudentWalletMutationInput,

    context: TContext,
  ): Promise<StudentWalletMutationResult>;
}
