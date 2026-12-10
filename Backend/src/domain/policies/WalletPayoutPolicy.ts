import {
    WalletBalances,
    WalletPolicy,
} from "./WalletPolicy";

import { PayoutPolicy } from "./PayoutPolicy";

export interface WalletPayoutBalanceChanges {

    availableBalance: number;

    pendingBalance: number;

    reservedBalance: number;

    totalWithdrawn: number;

    availableBalanceChange: number;

    pendingBalanceChange: number;

    reservedBalanceChange: number;
}

export class WalletPayoutPolicy {

    // ============================================
    // RESERVE PAYOUT AMOUNT
    // ============================================

    static reserve(
        wallet: WalletBalances,
        amount: number,
    ): WalletPayoutBalanceChanges {

        WalletPolicy.validate(wallet);

        PayoutPolicy.validateAvailableBalance(
            amount,
            wallet.availableBalance,
        );

        const updatedWallet = {
            ...wallet,

            availableBalance:
                wallet.availableBalance - amount,

            reservedBalance:
                wallet.reservedBalance + amount,
        };

        WalletPolicy.validate(updatedWallet);

        return {
            availableBalance:
                updatedWallet.availableBalance,

            pendingBalance:
                updatedWallet.pendingBalance,

            reservedBalance:
                updatedWallet.reservedBalance,

            totalWithdrawn:
                updatedWallet.totalWithdrawn,

            availableBalanceChange: -amount,

            pendingBalanceChange: 0,

            reservedBalanceChange: amount,
        };
    }

    // ============================================
    // RELEASE REJECTED PAYOUT AMOUNT
    // ============================================

    static release(
        wallet: WalletBalances,
        amount: number,
    ): WalletPayoutBalanceChanges {

        WalletPolicy.validate(wallet);

        PayoutPolicy.validateAmount(amount);

        if (wallet.reservedBalance < amount) {
            throw new Error(
                "Insufficient reserved balance for payout release",
            );
        }

        const updatedWallet = {
            ...wallet,

            availableBalance:
                wallet.availableBalance + amount,

            reservedBalance:
                wallet.reservedBalance - amount,
        };

        WalletPolicy.validate(updatedWallet);

        return {
            availableBalance:
                updatedWallet.availableBalance,

            pendingBalance:
                updatedWallet.pendingBalance,

            reservedBalance:
                updatedWallet.reservedBalance,

            totalWithdrawn:
                updatedWallet.totalWithdrawn,

            availableBalanceChange: amount,

            pendingBalanceChange: 0,

            reservedBalanceChange: -amount,
        };
    }

    // ============================================
    // SETTLE APPROVED PAYOUT AMOUNT
    // ============================================

    static settle(
        wallet: WalletBalances,
        amount: number,
    ): WalletPayoutBalanceChanges {

        WalletPolicy.validate(wallet);

        PayoutPolicy.validateAmount(amount);

        if (wallet.reservedBalance < amount) {
            throw new Error(
                "Insufficient reserved balance for payout settlement",
            );
        }

        const updatedWallet = {
            ...wallet,

            reservedBalance:
                wallet.reservedBalance - amount,

            totalWithdrawn:
                wallet.totalWithdrawn + amount,
        };

        WalletPolicy.validate(updatedWallet);

        return {
            availableBalance:
                updatedWallet.availableBalance,

            pendingBalance:
                updatedWallet.pendingBalance,

            reservedBalance:
                updatedWallet.reservedBalance,

            totalWithdrawn:
                updatedWallet.totalWithdrawn,

            availableBalanceChange: 0,

            pendingBalanceChange: 0,

            reservedBalanceChange: -amount,
        };
    }
}