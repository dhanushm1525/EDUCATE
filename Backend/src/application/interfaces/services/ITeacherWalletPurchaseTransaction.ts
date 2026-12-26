import { Wallet } from "../../../domain/entities/Wallet";

import { WalletTransaction } from "../../../domain/entities/WalletTransaction";

import { TeacherWalletPurchaseType } from "../../../domain/policies/TeacherWalletPurchasePolicy";

// ============================================
// TEACHER WALLET PURCHASE INPUT
// ============================================

export interface TeacherWalletPurchaseInput {
    // Teacher making the purchase.
    userId: string;

    // Course, live session or subscription purchase.
    type: TeacherWalletPurchaseType;

    // Positive integer amount in paise.
    amount: number;

    // Internal payment record ID.
    referenceId: string;

    // Description displayed in the wallet history.
    description: string;
}

// ============================================
// TEACHER WALLET PURCHASE RESULT
// ============================================

export interface TeacherWalletPurchaseResult {
    // Updated teacher earnings wallet.
    wallet: Wallet;

    // Corresponding wallet ledger transaction.
    transaction: WalletTransaction;

    // Indicates whether this purchase debit
    // was previously applied.
    alreadyApplied: boolean;
}

// ============================================
// TEACHER WALLET PURCHASE TRANSACTION CONTRACT
// ============================================

export interface ITeacherWalletPurchaseTransaction<TContext> {
    execute(
        input: TeacherWalletPurchaseInput,

        context: TContext,
    ): Promise<TeacherWalletPurchaseResult>;
}