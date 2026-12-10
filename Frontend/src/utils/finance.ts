import type {
    RevenueSourceType,
    WalletTransactionType,
} from "../types/finance";

// ============================================
// CURRENCY FORMATTER
// ============================================

const currencyFormatter =
    new Intl.NumberFormat(
        "en-IN",
        {
            style: "currency",
            currency: "INR",
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        },
    );

// ============================================
// FORMAT PAISE AS INR
// ============================================

export const formatMoney = (
    amountInPaise: number,
): string => {

    if (!Number.isSafeInteger(amountInPaise)) {

        return "—";
    }

    return currencyFormatter.format(
        amountInPaise / 100,
    );
};

// ============================================
// CONVERT RUPEE INPUT TO PAISE
// ============================================

export const rupeesToPaise = (
    value: string,
): number | null => {

    const normalizedValue =
        value.trim();

    // Only positive decimal currency input
    // with a maximum of two decimal places.

    const validAmountPattern =
        /^\d+(?:\.\d{1,2})?$/;

    if (
        !validAmountPattern.test(
            normalizedValue,
        )
    ) {

        return null;
    }

    const [
        rupees,
        fraction = "",
    ] = normalizedValue.split(".");

    const wholeRupees =
        Number(rupees);

    const fractionalPaise =
        Number(
            fraction.padEnd(2, "0"),
        );

    if (
        !Number.isSafeInteger(wholeRupees) ||

        wholeRupees >
        Math.floor(
            (
                Number.MAX_SAFE_INTEGER -
                fractionalPaise
            ) / 100,
        )
    ) {

        return null;
    }

    const amountInPaise =
        wholeRupees * 100 +
        fractionalPaise;

    if (
        !Number.isSafeInteger(amountInPaise) ||

        amountInPaise <= 0
    ) {

        return null;
    }

    return amountInPaise;
};

// ============================================
// FORMAT FINANCIAL DATE
// ============================================

const dateFormatter =
    new Intl.DateTimeFormat(
        "en-IN",
        {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "Asia/Kolkata",
        },
    );

export const formatFinanceDate = (
    value?: string,
): string => {

    if (!value) {

        return "—";
    }

    const date =
        new Date(value);

    if (
        Number.isNaN(
            date.getTime(),
        )
    ) {

        return "—";
    }

    return dateFormatter.format(date);
};

// ============================================
// REVENUE SOURCE LABELS
// ============================================

const revenueSourceLabels: Record<
    RevenueSourceType,
    string
> = {

    course:
        "Course purchase",

    live_class:
        "Live class",
};

export const getRevenueSourceLabel = (
    sourceType: RevenueSourceType,
): string => {

    return revenueSourceLabels[sourceType]
        ?? sourceType;
};

// ============================================
// WALLET TRANSACTION LABELS
// ============================================

const walletTransactionLabels: Record<
    WalletTransactionType,
    string
> = {

    earning_credit:
        "Earning credited",

    payout_reservation:
        "Withdrawal reserved",

    payout_release:
        "Withdrawal released",

    payout_settlement:
        "Withdrawal settled",

    earning_reversal:
        "Earning reversed",
};

export const getWalletTransactionLabel = (
    type: WalletTransactionType,
): string => {

    return walletTransactionLabels[type]
        ?? type;
};