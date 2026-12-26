import { StudentWallet } from "../../domain/entities/StudentWallet";

import { StudentWalletTransaction } from "../../domain/entities/StudentWalletTransaction";

import { StudentWalletTransactionResult } from "../../domain/repositories/studentWalletRepositories/IStudentWalletTransactionRepository";

import {
    StudentWalletResponseDTO,
    StudentWalletTransactionResponseDTO,
    StudentWalletTransactionHistoryResponseDTO,
} from "../dtos/studentWallet/StudentWalletResponseDTO";

export class StudentWalletResponseMapper {
    // ============================================
    // MAP STUDENT WALLET RESPONSE
    // ============================================

    static toWalletDTO(
        wallet: StudentWallet,
    ): StudentWalletResponseDTO {
        if (!wallet.walletId) {
            throw new Error(
                "Student wallet ID is missing",
            );
        }

        return {
            walletId: wallet.walletId,

            availableBalance:
                wallet.availableBalance,

            totalRecharged:
                wallet.totalRecharged,

            totalRefunded:
                wallet.totalRefunded,

            totalSpent:
                wallet.totalSpent,

            totalRechargeReversed:
                wallet.totalRechargeReversed,

            currency: wallet.currency,

            createdAt:
                wallet.createdAt.toISOString(),

            updatedAt:
                wallet.updatedAt.toISOString(),
        };
    }

    // ============================================
    // MAP WALLET TRANSACTION RESPONSE
    // ============================================

    static toTransactionDTO(
        transaction: StudentWalletTransaction,
    ): StudentWalletTransactionResponseDTO {
        if (!transaction.transactionId) {
            throw new Error(
                "Student wallet transaction ID is missing",
            );
        }

        return {
            transactionId:
                transaction.transactionId,

            type: transaction.type,

            amount: transaction.amount,

            balanceChange:
                transaction.balanceChange,

            balanceBefore:
                transaction.balanceBefore,

            balanceAfter:
                transaction.balanceAfter,

            referenceId:
                transaction.referenceId,

            description:
                transaction.description,

            currency:
                transaction.currency,

            createdAt:
                transaction.createdAt.toISOString(),
        };
    }

    // ============================================
    // MAP PAGINATED TRANSACTION HISTORY
    // ============================================

    static toTransactionHistoryDTO(
        result: StudentWalletTransactionResult,
    ): StudentWalletTransactionHistoryResponseDTO {
        return {
            transactions: result.transactions.map(
                (transaction) =>
                    this.toTransactionDTO(transaction),
            ),

            total: result.total,

            page: result.page,

            limit: result.limit,

            totalPages: result.totalPages,
        };
    }
}