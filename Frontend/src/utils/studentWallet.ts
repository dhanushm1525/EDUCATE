import {
    formatMoney,
    rupeesToPaise,
} from "./finance";

import {
    STUDENT_WALLET_RECHARGE_LIMITS,
    STUDENT_WALLET_TRANSACTION_LABELS,
} from "../constants/studentWallet";

import type {
    StudentWalletTransactionType,
} from "../types/studentWallet";

// ============================================
// GET TRANSACTION TYPE LABEL
// ============================================

export const getStudentWalletTransactionLabel = (
    type: StudentWalletTransactionType,
): string => {
    return (
        STUDENT_WALLET_TRANSACTION_LABELS[type] ??
        type
    );
};

// ============================================
// FORMAT SIGNED WALLET BALANCE CHANGE
// ============================================

export const formatStudentWalletBalanceChange = (
    balanceChange: number,
): string => {
    if (!Number.isSafeInteger(balanceChange)) {
        return "—";
    }

    if (balanceChange > 0) {
        return `+${formatMoney(balanceChange)}`;
    }

    return formatMoney(balanceChange);
};

// ============================================
// CONVERT PAISE TO RUPEE INPUT
// ============================================

export const paiseToRupeeInput = (
    amountInPaise: number,
): string => {
    if (
        !Number.isSafeInteger(amountInPaise) ||
        amountInPaise < 0
    ) {
        return "";
    }

    return (
        amountInPaise / 100
    ).toFixed(2).replace(/\.00$/, "");
};

// ============================================
// VALIDATE RECHARGE AMOUNT
// ============================================

export const validateStudentWalletRechargeAmount = (
    value: string,
): string | null => {
    if (!value.trim()) {
        return "Please enter a recharge amount";
    }

    const amount = rupeesToPaise(value);

    if (amount === null) {
        return "Enter a valid amount with up to two decimal places";
    }

    const {
        MIN_AMOUNT,

        MAX_AMOUNT,
    } = STUDENT_WALLET_RECHARGE_LIMITS;

    if (amount < MIN_AMOUNT) {
        return `Minimum recharge amount is ${formatMoney(MIN_AMOUNT)}`;
    }

    if (amount > MAX_AMOUNT) {
        return `Maximum recharge amount is ${formatMoney(MAX_AMOUNT)}`;
    }

    return null;
};

// ============================================
// GET RECHARGE AMOUNT IN PAISE
// ============================================

export const getValidStudentWalletRechargeAmount = (
    value: string,
): number | null => {
    const validationError =
        validateStudentWalletRechargeAmount(value);

    if (validationError !== null) {
        return null;
    }

    return rupeesToPaise(value);
};

// ============================================
// GENERATE UNIQUE RECHARGE REQUEST ID
// ============================================

export const generateStudentWalletRechargeRequestId =
    (): string => {
        return crypto.randomUUID();
    };