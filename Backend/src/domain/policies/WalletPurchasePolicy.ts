import {
    StudentWalletBalances,
    StudentWalletPolicy,
} from "./StudentWalletPolicy";

import {
    WalletBalances,
    WalletPolicy,
} from "./WalletPolicy";

import { UserRole } from "../../shared/enums/UserRole";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";
import { AppError } from "../../shared/errors/AppError";

// ============================================
// WALLET PURCHASE INPUT
// ============================================

export interface WalletPurchaseInput {
    role: UserRole;

    amount: number;

    studentWallet: StudentWalletBalances | null;

    teacherWallet: WalletBalances | null;
}

// ============================================
// WALLET PURCHASE BALANCE
// ============================================

export interface WalletPurchaseBalance {
    studentWalletBalance: number;

    teacherAvailableBalance: number;

    totalPurchasingBalance: number;

    currency: "INR";
}

// ============================================
// WALLET PURCHASE ALLOCATION
// ============================================

export interface WalletPurchaseAllocation {
    amount: number;

    studentWalletDebit: number;

    teacherWalletDebit: number;

    studentWalletBalanceBefore: number;

    studentWalletBalanceAfter: number;

    teacherWalletBalanceBefore: number;

    teacherWalletBalanceAfter: number;

    totalBalanceBefore: number;

    totalBalanceAfter: number;

    currency: "INR";
}

export class WalletPurchasePolicy {
    // ============================================
    // VALIDATE PURCHASER ROLE
    // ============================================

    static validateRole(role: UserRole): void {
        if (
            role !== UserRole.STUDENT &&
            role !== UserRole.TEACHER
        ) {
            throw new AppError(
                "You are not authorized to make wallet purchases",
                HttpStatusCode.FORBIDDEN,
            );
        }
    }

    // ============================================
    // GET TOTAL PURCHASING BALANCE
    // ============================================

    static getPurchasingBalance(
        role: UserRole,
        studentWallet: StudentWalletBalances | null,
        teacherWallet: WalletBalances | null,
    ): WalletPurchaseBalance {
        this.validateRole(role);

        let studentWalletBalance = 0;

        let teacherAvailableBalance = 0;

        // ============================================
        // VALIDATE RECHARGE AND REFUND WALLET
        // ============================================

        if (studentWallet) {
            StudentWalletPolicy.validate(studentWallet);

            studentWalletBalance =
                studentWallet.availableBalance;
        }

        // ============================================
        // INCLUDE AVAILABLE TEACHER EARNINGS
        // ============================================

        if (role === UserRole.TEACHER && teacherWallet) {
            WalletPolicy.validate(teacherWallet);

            teacherAvailableBalance =
                teacherWallet.availableBalance;
        }

        // ============================================
        // CALCULATE TOTAL PURCHASING BALANCE
        // ============================================

        const totalPurchasingBalance =
            studentWalletBalance +
            teacherAvailableBalance;

        if (!Number.isSafeInteger(totalPurchasingBalance)) {
            throw new Error(
                "Invalid total wallet purchasing balance",
            );
        }

        return {
            studentWalletBalance,

            teacherAvailableBalance,

            totalPurchasingBalance,

            currency: "INR",
        };
    }

    // ============================================
    // CALCULATE WALLET PURCHASE ALLOCATION
    // ============================================

    static allocate(
        input: WalletPurchaseInput,
    ): WalletPurchaseAllocation {
        this.validateRole(input.role);

        StudentWalletPolicy.validateAmount(input.amount);

        const purchasingBalance = this.getPurchasingBalance(
            input.role,
            input.studentWallet,
            input.teacherWallet,
        );

        const {
            studentWalletBalance,
            teacherAvailableBalance,
            totalPurchasingBalance,
        } = purchasingBalance;

        // ============================================
        // REQUIRE FULL WALLET PAYMENT
        // ============================================

        if (totalPurchasingBalance < input.amount) {
            throw new AppError(
                "Insufficient wallet balance",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // PRIORITY 1: RECHARGE AND REFUND BALANCE
        // ============================================

        const studentWalletDebit = Math.min(
            studentWalletBalance,
            input.amount,
        );

        // ============================================
        // PRIORITY 2: AVAILABLE TEACHER EARNINGS
        // ============================================

        const teacherWalletDebit =
            input.amount - studentWalletDebit;

        if (
            teacherWalletDebit > 0 &&
            input.role !== UserRole.TEACHER
        ) {
            throw new AppError(
                "Insufficient student wallet balance",
                HttpStatusCode.CONFLICT,
            );
        }

        if (teacherWalletDebit > teacherAvailableBalance) {
            throw new AppError(
                "Insufficient available teacher earnings",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // CALCULATE REMAINING BALANCES
        // ============================================

        const studentWalletBalanceAfter =
            studentWalletBalance - studentWalletDebit;

        const teacherWalletBalanceAfter =
            teacherAvailableBalance - teacherWalletDebit;

        const totalBalanceAfter =
            studentWalletBalanceAfter +
            teacherWalletBalanceAfter;

        // ============================================
        // VALIDATE PURCHASE INVARIANTS
        // ============================================

        if (
            !Number.isSafeInteger(studentWalletDebit) ||
            !Number.isSafeInteger(teacherWalletDebit) ||
            !Number.isSafeInteger(totalBalanceAfter) ||
            studentWalletDebit < 0 ||
            teacherWalletDebit < 0 ||
            studentWalletBalanceAfter < 0 ||
            teacherWalletBalanceAfter < 0 ||
            studentWalletDebit + teacherWalletDebit !== input.amount ||
            totalBalanceAfter !== totalPurchasingBalance - input.amount
        ) {
            throw new Error(
                "Wallet purchase allocation invariant violated",
            );
        }

        // ============================================
        // RETURN PURCHASE ALLOCATION
        // ============================================

        return {
            amount: input.amount,

            studentWalletDebit,

            teacherWalletDebit,

            studentWalletBalanceBefore:
                studentWalletBalance,

            studentWalletBalanceAfter,

            teacherWalletBalanceBefore:
                teacherAvailableBalance,

            teacherWalletBalanceAfter,

            totalBalanceBefore:
                totalPurchasingBalance,

            totalBalanceAfter,

            currency: "INR",
        };
    }
}