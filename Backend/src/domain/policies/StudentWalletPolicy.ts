import { StudentWallet } from "../entities/StudentWallet";

import { StudentWalletTransactionType } from "../../shared/enums/StudentWalletTransactionType";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

import { AppError } from "../../shared/errors/AppError";

// ============================================
// WALLET FINANCIAL STATE
// ============================================

export type StudentWalletBalances = Pick<
    StudentWallet,
    | "availableBalance"
    | "totalRecharged"
    | "totalRefunded"
    | "totalSpent"
    | "totalRechargeReversed"
    | "currency"
>;

// ============================================
// WALLET MUTATION RESULT
// ============================================

export interface StudentWalletMutation {
    balances: StudentWalletBalances;

    type: StudentWalletTransactionType;

    amount: number;

    balanceChange: number;

    balanceBefore: number;

    balanceAfter: number;
}

export class StudentWalletPolicy {
    // ============================================
    // VALIDATE TRANSACTION AMOUNT
    // ============================================

    static validateAmount(amount: number): void {
        if (!Number.isSafeInteger(amount) || amount <= 0) {
            throw new AppError(
                "Wallet transaction amount must be a positive integer in paise",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    // ============================================
    // VALIDATE WALLET FINANCIAL STATE
    // ============================================

    static validate(wallet: StudentWalletBalances): void {
        const values = [
            wallet.availableBalance,
            wallet.totalRecharged,
            wallet.totalRefunded,
            wallet.totalSpent,
            wallet.totalRechargeReversed,
        ];

        if (
            wallet.currency !== "INR" ||
            values.some(
                (value) =>
                    !Number.isSafeInteger(value) || value < 0,
            )
        ) {
            throw new Error(
                "Invalid student wallet financial state",
            );
        }

        if (
            wallet.totalRechargeReversed >
            wallet.totalRecharged
        ) {
            throw new Error(
                "Recharge reversals exceed total recharges",
            );
        }

        const totalCredits =
            wallet.totalRecharged +
            wallet.totalRefunded;

        const totalDebits =
            wallet.totalSpent +
            wallet.totalRechargeReversed;

        const expectedBalance =
            totalCredits - totalDebits;

        if (
            !Number.isSafeInteger(totalCredits) ||
            !Number.isSafeInteger(totalDebits) ||
            !Number.isSafeInteger(expectedBalance) ||
            expectedBalance < 0 ||
            wallet.availableBalance !== expectedBalance
        ) {
            throw new Error(
                "Student wallet balance invariant violated",
            );
        }
    }

    // ============================================
    // VALIDATE AVAILABLE BALANCE
    // ============================================

    static validateAvailableBalance(
        wallet: StudentWalletBalances,
        amount: number,
    ): void {
        this.validate(wallet);

        this.validateAmount(amount);

        if (wallet.availableBalance < amount) {
            throw new AppError(
                "Insufficient wallet balance",
                HttpStatusCode.CONFLICT,
            );
        }
    }

    // ============================================
    // APPLY WALLET TRANSACTION
    // ============================================

    static apply(
        wallet: StudentWalletBalances,
        type: StudentWalletTransactionType,
        amount: number,
    ): StudentWalletMutation {
        this.validate(wallet);

        this.validateAmount(amount);

        const balanceBefore =
            wallet.availableBalance;

        const balances: StudentWalletBalances = {
            availableBalance: wallet.availableBalance,

            totalRecharged: wallet.totalRecharged,

            totalRefunded: wallet.totalRefunded,

            totalSpent: wallet.totalSpent,

            totalRechargeReversed:
                wallet.totalRechargeReversed,

            currency: wallet.currency,
        };

        let balanceChange: number;

        switch (type) {
            // ============================================
            // WALLET RECHARGE
            // ============================================

            case StudentWalletTransactionType.RECHARGE: {
                balanceChange = amount;

                balances.totalRecharged += amount;

                break;
            }

            // ============================================
            // LIVE SESSION REFUND
            // ============================================

            case StudentWalletTransactionType.LIVE_SESSION_REFUND: {
                balanceChange = amount;

                balances.totalRefunded += amount;

                break;
            }

            // ============================================
            // PLATFORM PURCHASES
            // ============================================

            case StudentWalletTransactionType.COURSE_PURCHASE:
            case StudentWalletTransactionType.LIVE_SESSION_PURCHASE:
            case StudentWalletTransactionType.SUBSCRIPTION_PURCHASE: {
                this.validateAvailableBalance(
                    wallet,
                    amount,
                );

                balanceChange = -amount;

                balances.totalSpent += amount;

                break;
            }

            // ============================================
            // RECHARGE REVERSAL
            // ============================================

            case StudentWalletTransactionType.RECHARGE_REVERSAL: {
                this.validateAvailableBalance(
                    wallet,
                    amount,
                );

                const remainingRechargeAmount =
                    wallet.totalRecharged -
                    wallet.totalRechargeReversed;

                if (amount > remainingRechargeAmount) {
                    throw new AppError(
                        "Recharge reversal exceeds the remaining recharge amount",
                        HttpStatusCode.CONFLICT,
                    );
                }

                balanceChange = -amount;

                balances.totalRechargeReversed += amount;

                break;
            }

            // ============================================
            // UNSUPPORTED TRANSACTION
            // ============================================

            default: {
                throw new AppError(
                    "Unsupported student wallet transaction type",
                    HttpStatusCode.BAD_REQUEST,
                );
            }
        }

        // ============================================
        // CALCULATE UPDATED BALANCE
        // ============================================

        balances.availableBalance =
            balanceBefore + balanceChange;

        // ============================================
        // VALIDATE FINAL FINANCIAL STATE
        // ============================================

        this.validate(balances);

        // ============================================
        // RETURN MUTATION RESULT
        // ============================================

        return {
            balances,

            type,

            amount,

            balanceChange,

            balanceBefore,

            balanceAfter: balances.availableBalance,
        };
    }
}