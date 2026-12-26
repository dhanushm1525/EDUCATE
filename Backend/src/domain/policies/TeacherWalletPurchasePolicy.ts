import {
    WalletBalances,
    WalletPolicy,
} from "./WalletPolicy";

import { StudentWalletPolicy } from "./StudentWalletPolicy";

import { WalletTransactionType } from "../../shared/enums/WalletTransactionType";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

import { AppError } from "../../shared/errors/AppError";

// ============================================
// SUPPORTED PURCHASE TYPES
// ============================================

export type TeacherWalletPurchaseType =
    | WalletTransactionType.COURSE_PURCHASE
    | WalletTransactionType.LIVE_SESSION_PURCHASE
    | WalletTransactionType.SUBSCRIPTION_PURCHASE;

// ============================================
// TEACHER WALLET PURCHASE RESULT
// ============================================

export interface TeacherWalletPurchaseMutation {
    balances: WalletBalances & {
        totalSpent: number;
    };

    type: TeacherWalletPurchaseType;

    amount: number;

    availableBalanceChange: number;

    pendingBalanceChange: number;

    reservedBalanceChange: number;

    availableBalanceBefore: number;

    availableBalanceAfter: number;
}

export class TeacherWalletPurchasePolicy {
    // ============================================
    // VALIDATE PURCHASE TYPE
    // ============================================

    static validateType(
        type: WalletTransactionType,
    ): void {
        if (
            type !== WalletTransactionType.COURSE_PURCHASE &&
            type !== WalletTransactionType.LIVE_SESSION_PURCHASE &&
            type !== WalletTransactionType.SUBSCRIPTION_PURCHASE
        ) {
            throw new AppError(
                "Unsupported teacher wallet purchase type",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    // ============================================
    // VALIDATE AVAILABLE EARNINGS
    // ============================================

    static validateAvailableBalance(
        wallet: WalletBalances,
        amount: number,
    ): void {
        WalletPolicy.validate(wallet);

        StudentWalletPolicy.validateAmount(amount);

        if (wallet.availableBalance < amount) {
            throw new AppError(
                "Insufficient available teacher earnings",
                HttpStatusCode.CONFLICT,
            );
        }
    }

    // ============================================
    // APPLY TEACHER WALLET PURCHASE
    // ============================================

    static apply(
        wallet: WalletBalances,
        type: TeacherWalletPurchaseType,
        amount: number,
    ): TeacherWalletPurchaseMutation {
        // ============================================
        // VALIDATE PURCHASE
        // ============================================

        this.validateType(type);

        this.validateAvailableBalance(wallet, amount);

        const availableBalanceBefore =
            wallet.availableBalance;

        const totalSpent =
            WalletPolicy.getTotalSpent(wallet);

        // ============================================
        // CALCULATE UPDATED BALANCES
        // ============================================

        const balances: WalletBalances & {
            totalSpent: number;
        } = {
            availableBalance:
                wallet.availableBalance - amount,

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

            totalSpent:
                totalSpent + amount,

            currency:
                wallet.currency,
        };

        // ============================================
        // VALIDATE UPDATED FINANCIAL STATE
        // ============================================

        WalletPolicy.validate(balances);

        // ============================================
        // RETURN WALLET MUTATION RESULT
        // ============================================

        return {
            balances,

            type,

            amount,

            availableBalanceChange: -amount,

            pendingBalanceChange: 0,

            reservedBalanceChange: 0,

            availableBalanceBefore,

            availableBalanceAfter:
                balances.availableBalance,
        };
    }
}