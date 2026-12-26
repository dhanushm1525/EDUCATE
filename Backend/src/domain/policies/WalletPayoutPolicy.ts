import {
  WalletBalances,
  WalletPolicy,
} from "./WalletPolicy";

import { PayoutPolicy } from "./PayoutPolicy";

// ============================================
// WALLET PAYOUT BALANCE CHANGES
// ============================================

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
  // CREATE PLAIN WALLET BALANCE OBJECT
  // ============================================

  private static copyBalances(
    wallet: WalletBalances,
  ): WalletBalances {
    return {
      availableBalance: wallet.availableBalance,

      pendingBalance: wallet.pendingBalance,

      reservedBalance: wallet.reservedBalance,

      totalEarned: wallet.totalEarned,

      totalReversed: wallet.totalReversed,

      totalWithdrawn: wallet.totalWithdrawn,

      totalSpent: WalletPolicy.getTotalSpent(wallet),

      currency: wallet.currency,
    };
  }

  // ============================================
  // RESERVE PAYOUT AMOUNT
  // ============================================

  static reserve(
    wallet: WalletBalances,
    amount: number,
  ): WalletPayoutBalanceChanges {
    const balances = this.copyBalances(wallet);

    WalletPolicy.validate(balances);

    PayoutPolicy.validateAvailableBalance(
      amount,
      balances.availableBalance,
    );

    const updatedWallet: WalletBalances = {
      ...balances,

      availableBalance:
        balances.availableBalance - amount,

      reservedBalance:
        balances.reservedBalance + amount,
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
    const balances = this.copyBalances(wallet);

    WalletPolicy.validate(balances);

    PayoutPolicy.validateAmount(amount);

    if (balances.reservedBalance < amount) {
      throw new Error(
        "Insufficient reserved balance for payout release",
      );
    }

    const updatedWallet: WalletBalances = {
      ...balances,

      availableBalance:
        balances.availableBalance + amount,

      reservedBalance:
        balances.reservedBalance - amount,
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
    const balances = this.copyBalances(wallet);

    WalletPolicy.validate(balances);

    PayoutPolicy.validateAmount(amount);

    if (balances.reservedBalance < amount) {
      throw new Error(
        "Insufficient reserved balance for payout settlement",
      );
    }

    const updatedWallet: WalletBalances = {
      ...balances,

      reservedBalance:
        balances.reservedBalance - amount,

      totalWithdrawn:
        balances.totalWithdrawn + amount,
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