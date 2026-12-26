import { Wallet } from "../entities/Wallet";

// ============================================
// WALLET FINANCIAL STATE
// ============================================

export type WalletBalances = Pick<
  Wallet,
  | "availableBalance"
  | "pendingBalance"
  | "reservedBalance"
  | "totalEarned"
  | "totalReversed"
  | "totalWithdrawn"
  | "totalSpent"
  | "currency"
>;

export class WalletPolicy {
  // ============================================
  // NORMALIZE LEGACY WALLET SPENDING TOTAL
  // ============================================

  static getTotalSpent(wallet: WalletBalances): number {
    return wallet.totalSpent === undefined
      ? 0
      : wallet.totalSpent;
  }

  // ============================================
  // VALIDATE WALLET FINANCIAL STATE
  // ============================================

  static validate(wallet: WalletBalances): void {
    const totalSpent = this.getTotalSpent(wallet);

    const values = [
      wallet.availableBalance,
      wallet.pendingBalance,
      wallet.reservedBalance,
      wallet.totalEarned,
      wallet.totalReversed,
      wallet.totalWithdrawn,
      totalSpent,
    ];

    if (
      wallet.currency !== "INR" ||
      values.some(
        (value) =>
          !Number.isSafeInteger(value) ||
          value < 0,
      )
    ) {
      throw new Error(
        "Invalid wallet financial state",
      );
    }

    // ============================================
    // CALCULATE CURRENT WALLET BALANCE
    // ============================================

    const currentBalance =
      wallet.availableBalance +
      wallet.pendingBalance +
      wallet.reservedBalance;

    // ============================================
    // CALCULATE LIFETIME WALLET DEDUCTIONS
    // ============================================

    const totalDeductions =
      wallet.totalReversed +
      wallet.totalWithdrawn +
      totalSpent;

    // ============================================
    // CALCULATE EXPECTED WALLET BALANCE
    // ============================================

    const expectedBalance =
      wallet.totalEarned - totalDeductions;

    // ============================================
    // VALIDATE FINANCIAL INVARIANT
    // ============================================

    if (
      !Number.isSafeInteger(currentBalance) ||
      !Number.isSafeInteger(totalDeductions) ||
      !Number.isSafeInteger(expectedBalance) ||
      expectedBalance < 0 ||
      currentBalance !== expectedBalance
    ) {
      throw new Error(
        "Wallet balance invariant violated",
      );
    }
  }
}