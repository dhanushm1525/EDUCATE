import { useCallback } from "react";

import { useFinanceQuery } from "./useFinanceQuery";

import { useAuthStore } from "../store/authStore";

import { studentWalletService } from "../services/studentWallet.service";

import { teacherFinanceService } from "../services/teacherFinance.service";

// ============================================
// WALLET PURCHASE BALANCE
// All monetary amounts are in paise.
// ============================================

export interface WalletPurchaseBalance {
  studentWalletBalance: number;

  teacherAvailableBalance: number;

  totalAvailableBalance: number;

  currency: "INR";
}

// ============================================
// VALIDATE BALANCE
// ============================================

function validateBalance(balance: number): void {
  if (
    !Number.isSafeInteger(balance) ||
    balance < 0
  ) {
    throw new Error("Invalid wallet balance");
  }
}

// ============================================
// WALLET PURCHASE BALANCE HOOK
// ============================================

export function useWalletPurchaseBalance(
  enabled = true,
) {
  const userId = useAuthStore(
    (state) => state.user?.id,
  );

  const role = useAuthStore(
    (state) => state.user?.role,
  );

  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated,
  );

  // ============================================
  // WALLET ACCESS ELIGIBILITY
  // ============================================

  const canAccessWallet = Boolean(
    enabled &&
      isAuthenticated &&
      userId &&
      (role === "student" || role === "teacher"),
  );

  // ============================================
  // FETCH AVAILABLE PURCHASE BALANCE
  // ============================================

  const fetchBalance = useCallback(
    async (
      signal: AbortSignal,
    ): Promise<WalletPurchaseBalance> => {
      if (
        !userId ||
        (role !== "student" && role !== "teacher")
      ) {
        throw new Error("Wallet access is unavailable");
      }

      const [studentWallet, teacherWallet] =
        await Promise.all([
          studentWalletService.getWallet(signal),

          role === "teacher"
            ? teacherFinanceService.getWallet(signal)
            : Promise.resolve(null),
        ]);

      // ========================================
      // CHECK WALLET CURRENCY
      // ========================================

      if (
        studentWallet.currency !== "INR" ||
        (teacherWallet &&
          teacherWallet.currency !== "INR")
      ) {
        throw new Error("Unsupported wallet currency");
      }

      // ========================================
      // PURCHASE ELIGIBLE BALANCES
      // ========================================

      const studentWalletBalance =
        studentWallet.availableBalance;

      const teacherAvailableBalance =
        teacherWallet?.availableBalance ?? 0;

      validateBalance(studentWalletBalance);

      validateBalance(teacherAvailableBalance);

      // ========================================
      // TOTAL PURCHASE BALANCE
      // ========================================

      const totalAvailableBalance =
        studentWalletBalance +
        teacherAvailableBalance;

      validateBalance(totalAvailableBalance);

      return {
        studentWalletBalance,

        teacherAvailableBalance,

        totalAvailableBalance,

        currency: "INR",
      };
    },

    [userId, role],
  );

  // ============================================
  // FETCH WALLET BALANCE
  // ============================================

  const balance = useFinanceQuery(
    fetchBalance,

    canAccessWallet,
  );

  // ============================================
  // CHECK PURCHASE AFFORDABILITY
  // ============================================

  const canAfford = (amount: number): boolean => {
    if (
      !canAccessWallet ||
      balance.isLoading ||
      balance.errorMessage ||
      !balance.data ||
      !Number.isSafeInteger(amount) ||
      amount <= 0
    ) {
      return false;
    }

    return (
      balance.data.totalAvailableBalance >= amount
    );
  };

  // ============================================
  // RETURN STATE AND ACTIONS
  // ============================================

  return {
    data: balance.data,

    isLoading: balance.isLoading,

    errorMessage: balance.errorMessage,

    refresh: balance.refresh,

    canAccessWallet,

    canAfford,
  };
}