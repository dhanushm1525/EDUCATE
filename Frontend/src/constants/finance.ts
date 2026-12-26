import type {
  RevenueSourceType,
  EarningStatus,
  PayoutStatus,
  WalletTransactionType,
} from "../types/finance";

interface FilterOption<T> {
  label: string;

  value: T;
}

// ============================================
// REVENUE SOURCE FILTERS
// ============================================

export const REVENUE_SOURCE_OPTIONS: FilterOption<RevenueSourceType>[] =
  [
    {
      label: "Course purchase",
      value: "course",
    },

    {
      label: "Live class",
      value: "live_class",
    },
  ];

// ============================================
// EARNING STATUS FILTERS
// ============================================

export const EARNING_STATUS_OPTIONS: FilterOption<EarningStatus>[] =
  [
    {
      label: "Pending",
      value: "pending",
    },

    {
      label: "Available",
      value: "available",
    },

    {
      label: "Reversed",
      value: "reversed",
    },
  ];

// ============================================
// PAYOUT STATUS FILTERS
// ============================================

export const PAYOUT_STATUS_OPTIONS: FilterOption<PayoutStatus>[] =
  [
    {
      label: "Pending",
      value: "pending",
    },

    {
      label: "Approved",
      value: "approved",
    },

    {
      label: "Rejected",
      value: "rejected",
    },

    {
      label: "Paid",
      value: "paid",
    },
  ];

// ============================================
// WALLET TRANSACTION FILTERS
// ============================================

export const WALLET_TRANSACTION_OPTIONS: FilterOption<WalletTransactionType>[] =
  [
    {
      label: "Earning credit",
      value: "earning_credit",
    },

    {
      label: "Earning release",
      value: "earning_release",
    },

    {
      label: "Withdrawal reservation",
      value: "payout_reservation",
    },

    {
      label: "Withdrawal release",
      value: "payout_release",
    },

    {
      label: "Withdrawal settlement",
      value: "payout_settlement",
    },

    {
      label: "Earning reversal",
      value: "earning_reversal",
    },

    {
      label: "Course purchase",
      value: "course_purchase",
    },

    {
      label: "Live session purchase",
      value: "live_session_purchase",
    },

    {
      label: "Subscription purchase",
      value: "subscription_purchase",
    },
  ];