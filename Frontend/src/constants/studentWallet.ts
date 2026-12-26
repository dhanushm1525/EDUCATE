import type {
    StudentWalletTransactionType,
    StudentWalletRechargeStatus,
} from "../types/studentWallet";

// ============================================
// RECHARGE AMOUNT LIMITS
// Amounts are represented in paise.
// ============================================

export const STUDENT_WALLET_RECHARGE_LIMITS = {
    MIN_AMOUNT: 100,

    MAX_AMOUNT: 1_000_000,
} as const;

// ============================================
// PREDEFINED RECHARGE AMOUNTS
// ============================================

export const STUDENT_WALLET_RECHARGE_AMOUNTS = [
    10_000,
    25_000,
    50_000,
    100_000,
    200_000,
    500_000,
] as const;

// ============================================
// TRANSACTION HISTORY CONFIGURATION
// ============================================

export const STUDENT_WALLET_DEFAULT_PAGE = 1;

export const STUDENT_WALLET_PAGE_SIZE = 10;

// ============================================
// TRANSACTION TYPE LABELS
// ============================================

export const STUDENT_WALLET_TRANSACTION_LABELS: Record<
    StudentWalletTransactionType,
    string
> = {
    recharge: "Wallet Recharge",

    live_session_refund: "Live Session Refund",

    course_purchase: "Course Purchase",

    live_session_purchase: "Live Session Purchase",

    subscription_purchase: "Subscription Purchase",

    recharge_reversal: "Recharge Reversal",
};

// ============================================
// TRANSACTION FILTER OPTIONS
// ============================================

export const STUDENT_WALLET_TRANSACTION_FILTERS: {
    label: string;
    value: StudentWalletTransactionType | "all";
}[] = [
        {
            label: "All Transactions",

            value: "all",
        },
        {
            label: "Recharges",

            value: "recharge",
        },
        {
            label: "Live Session Refunds",

            value: "live_session_refund",
        },
        {
            label: "Course Purchases",

            value: "course_purchase",
        },
        {
            label: "Live Session Purchases",

            value: "live_session_purchase",
        },
        {
            label: "Subscription Purchases",

            value: "subscription_purchase",
        },
        {
            label: "Recharge Reversals",

            value: "recharge_reversal",
        },
    ];

// ============================================
// RECHARGE STATUS LABELS
// ============================================

export const STUDENT_WALLET_RECHARGE_STATUS_LABELS: Record<
    StudentWalletRechargeStatus,
    string
> = {
    initiated: "Initiated",

    order_created: "Awaiting Payment",

    credited: "Successful",

    failed: "Failed",

    reconciliation_required: "Processing",
};