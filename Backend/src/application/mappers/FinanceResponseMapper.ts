import { TeacherEarning } from "../../domain/entities/TeacherEarning";
import { Wallet } from "../../domain/entities/Wallet";
import { WalletTransaction } from "../../domain/entities/WalletTransaction";
import { PayoutRequest } from "../../domain/entities/PayoutRequest";

import { EarningsSummary } from "../../domain/repositories/earningRepositories/ITeacherEarningRepository";

import { FinancePaginationDTO } from "../dtos/finance/FinancePaginationDTO";
import { FinanceSummaryResponseDTO } from "../dtos/finance/FinanceSummaryResponseDTO";
import { WalletResponseDTO } from "../dtos/finance/WalletResponseDTO";
import { TeacherEarningResponseDTO } from "../dtos/finance/TeacherEarningsResponseDTO";
import { WalletTransactionResponseDTO } from "../dtos/finance/WalletTransactionsResponseDTO";
import { PayoutRequestResponseDTO } from "../dtos/finance/PayoutRequestsResponseDTO";

export class FinanceResponseMapper {

    // ============================================
    // PAGINATION
    // ============================================

    static toPagination(
        page: number,
        limit: number,
        total: number,
    ): FinancePaginationDTO {
        return {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        };
    }

    // ============================================
    // FINANCIAL SUMMARY
    // ============================================

    static toSummaryDTO(
        summary: EarningsSummary,
    ): FinanceSummaryResponseDTO {
        return {
            grossRevenue: summary.grossRevenue,

            totalCommission: summary.totalCommission,

            totalTeacherEarnings:
                summary.totalTeacherEarnings,

            pendingEarnings: summary.pendingEarnings,

            availableEarnings: summary.availableEarnings,

            totalSales: summary.totalSales,

            currency: "INR",
        };
    }

    // ============================================
    // TEACHER EARNING
    // ============================================

    static toEarningDTO(
        earning: TeacherEarning,
    ): TeacherEarningResponseDTO {

        if (!earning.earningId) {
            throw new Error(
                "Teacher earning ID is missing",
            );
        }

        return {
            earningId: earning.earningId,

            paymentId: earning.paymentId,

            sourceType: earning.sourceType,
            sourceId: earning.sourceId,

            teacherId: earning.teacherId,
            learnerId: earning.learnerId,

            grossAmount: earning.grossAmount,

            commissionPercentage:
                earning.commissionPercentage,

            commissionAmount:
                earning.commissionAmount,

            teacherAmount: earning.teacherAmount,

            currency: earning.currency,

            status: earning.status,

            availableAt:
                earning.availableAt?.toISOString(),

            reversedAt:
                earning.reversedAt?.toISOString(),

            createdAt:
                earning.createdAt.toISOString(),

            updatedAt:
                earning.updatedAt.toISOString(),
        };
    }

    static toEarningDTOList(
        earnings: TeacherEarning[],
    ): TeacherEarningResponseDTO[] {
        return earnings.map(
            (earning) => this.toEarningDTO(earning),
        );
    }

    // ============================================
    // WALLET
    // ============================================

    static toWalletDTO(
        wallet: Wallet,
    ): WalletResponseDTO {

        if (!wallet.walletId) {
            throw new Error(
                "Wallet ID is missing",
            );
        }

        return {
            walletId: wallet.walletId,

            userId: wallet.userId,

            availableBalance:
                wallet.availableBalance,

            pendingBalance:
                wallet.pendingBalance,

            reservedBalance:
                wallet.reservedBalance,

            totalEarned:
                wallet.totalEarned,

            totalReversed:
                wallet.totalReversed,

            totalWithdrawn:
                wallet.totalWithdrawn,

            currency: wallet.currency,
        };
    }

    // ============================================
    // EMPTY WALLET RESPONSE
    // ============================================

    static toEmptyWalletDTO(
        userId: string,
    ): WalletResponseDTO {
        return {
            walletId: null,

            userId,

            availableBalance: 0,
            pendingBalance: 0,
            reservedBalance: 0,

            totalEarned: 0,
            totalReversed: 0,
            totalWithdrawn: 0,

            currency: "INR",
        };
    }

    // ============================================
    // WALLET TRANSACTION
    // ============================================

    static toWalletTransactionDTO(
        transaction: WalletTransaction,
    ): WalletTransactionResponseDTO {

        if (!transaction.transactionId) {
            throw new Error(
                "Wallet transaction ID is missing",
            );
        }

        return {
            transactionId:
                transaction.transactionId,

            walletId: transaction.walletId,
            userId: transaction.userId,

            type: transaction.type,

            amount: transaction.amount,

            availableBalanceChange:
                transaction.availableBalanceChange,

            pendingBalanceChange:
                transaction.pendingBalanceChange,

            reservedBalanceChange:
                transaction.reservedBalanceChange,

            availableBalanceAfter:
                transaction.availableBalanceAfter,

            pendingBalanceAfter:
                transaction.pendingBalanceAfter,

            reservedBalanceAfter:
                transaction.reservedBalanceAfter,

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

    static toWalletTransactionDTOList(
        transactions: WalletTransaction[],
    ): WalletTransactionResponseDTO[] {
        return transactions.map(
            (transaction) =>
                this.toWalletTransactionDTO(
                    transaction,
                ),
        );
    }

    // ============================================
    // PAYOUT REQUEST
    // ============================================

    static toPayoutDTO(
        payout: PayoutRequest,
    ): PayoutRequestResponseDTO {

        if (!payout.payoutId) {
            throw new Error(
                "Payout request ID is missing",
            );
        }

        return {
            payoutId: payout.payoutId,

            teacherId: payout.teacherId,
            walletId: payout.walletId,

            amount: payout.amount,

            currency: payout.currency,

            status: payout.status,

            settlementReference:
                payout.settlementReference,

            rejectionReason:
                payout.rejectionReason,

            reviewedBy:
                payout.reviewedBy,

            reviewedAt:
                payout.reviewedAt?.toISOString(),

            settledBy:
                payout.settledBy,

            settledAt:
                payout.settledAt?.toISOString(),

            createdAt:
                payout.createdAt.toISOString(),

            updatedAt:
                payout.updatedAt.toISOString(),
        };
    }

    static toPayoutDTOList(
        payouts: PayoutRequest[],
    ): PayoutRequestResponseDTO[] {
        return payouts.map(
            (payout) => this.toPayoutDTO(payout),
        );
    }
}