import type { CouponRecord } from "../types/coupon";

export type CouponDisplayStatus =
    | "active"
    | "inactive"
    | "upcoming"
    | "expired"
    | "exhausted";

// ============================================
// CURRENCY CONVERSION
// ============================================

export function rupeesToPaise(value: number): number {
    if (!Number.isFinite(value) || value < 0) {
        throw new Error("Invalid monetary amount");
    }

    const amount = Math.round(value * 100);

    if (!Number.isSafeInteger(amount)) {
        throw new Error("Monetary amount is too large");
    }

    return amount;
}

export function paiseToRupees(value: number): number {
    return value / 100;
}

// ============================================
// CURRENCY FORMATTING
// ============================================

const currencyFormatter = new Intl.NumberFormat(
    "en-IN",
    {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    },
);

export function formatCouponAmount(
    amount: number,
): string {
    return currencyFormatter.format(
        paiseToRupees(amount),
    );
}

// ============================================
// DISCOUNT FORMATTING
// ============================================

export function formatCouponDiscount(
    coupon: Pick<
        CouponRecord,
        "discountType" | "discountValue"
    >,
): string {

    if (coupon.discountType === "percentage") {
        return `${coupon.discountValue}%`;
    }

    return formatCouponAmount(
        coupon.discountValue,
    );
}

// ============================================
// DISPLAY STATUS
// ============================================

export function getCouponDisplayStatus(
    coupon: CouponRecord,
    now: number,
): CouponDisplayStatus {

    if (
        new Date(coupon.expiresAt).getTime() <= now
    ) {
        return "expired";
    }

    if (!coupon.isActive) {
        return "inactive";
    }

    if (
        new Date(coupon.startsAt).getTime() > now
    ) {
        return "upcoming";
    }

    if (
        coupon.remainingUsage !== null &&
        coupon.remainingUsage <= 0
    ) {
        return "exhausted";
    }

    return "active";
}