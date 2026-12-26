import { StudentWalletTransactionType } from "../../../shared/enums/StudentWalletTransactionType";

// ============================================
// STUDENT WALLET RESPONSE DTO
// ============================================

export interface StudentWalletResponseDTO {
    walletId: string;

    availableBalance: number;

    totalRecharged: number;

    totalRefunded: number;

    totalSpent: number;

    totalRechargeReversed: number;

    currency: "INR";

    createdAt: string;

    updatedAt: string;
}

// ============================================
// STUDENT WALLET TRANSACTION RESPONSE DTO
// ============================================

export interface StudentWalletTransactionResponseDTO {
    transactionId: string;

    type: StudentWalletTransactionType;

    amount: number;

    balanceChange: number;

    balanceBefore: number;

    balanceAfter: number;

    referenceId: string;

    description: string;

    currency: "INR";

    createdAt: string;
}

// ============================================
// STUDENT WALLET TRANSACTION HISTORY RESPONSE
// ============================================

export interface StudentWalletTransactionHistoryResponseDTO {
    transactions: StudentWalletTransactionResponseDTO[];

    total: number;

    page: number;

    limit: number;

    totalPages: number;
}