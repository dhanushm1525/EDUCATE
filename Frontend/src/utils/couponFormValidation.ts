import type { CouponRecord } from "../types/coupon";

import type {
    CouponFormValues,
    CouponFormErrors,
} from "../types/couponForm";

const COUPON_CODE_PATTERN = /^[A-Z0-9_-]{3,30}$/;

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

const MONEY_PATTERN = /^\d+(\.\d{1,2})?$/;

const INTEGER_PATTERN = /^\d+$/;

// ============================================
// NUMBER VALIDATION
// ============================================

function isPositiveInteger(value: string): boolean {
    const normalized = value.trim();

    if (!INTEGER_PATTERN.test(normalized)) {
        return false;
    }

    const number = Number(normalized);

    return Number.isSafeInteger(number) && number > 0;
}

function isValidMoney(
    value: string,
    allowZero: boolean = false,
): boolean {
    const normalized = value.trim();

    if (!MONEY_PATTERN.test(normalized)) {
        return false;
    }

    const amount = Number(normalized);

    const paise = Math.round(amount * 100);

    if (
        !Number.isFinite(amount) ||
        !Number.isSafeInteger(paise)
    ) {
        return false;
    }

    return allowZero ? paise >= 0 : paise > 0;
}

// ============================================
// COUPON FORM VALIDATION
// ============================================

export function validateCouponForm(
    values: CouponFormValues,
    now: number,
    existingCoupon?: CouponRecord,
): CouponFormErrors {
    const errors: CouponFormErrors = {};

    // ============================================
    // BASIC INFORMATION
    // ============================================

    const code = values.code.trim().toUpperCase();

    if (!COUPON_CODE_PATTERN.test(code)) {
        errors.code =
            "Use 3–30 letters, numbers, underscores or hyphens";
    }

    if (values.description.trim().length > 500) {
        errors.description =
            "Description cannot exceed 500 characters";
    }

    if (
        values.visibility !== "public" &&
        values.visibility !== "private"
    ) {
        errors.visibility =
            "Select a valid coupon visibility";
    }

    // ============================================
    // DISCOUNT
    // ============================================

    if (values.discountType === "percentage") {
        if (
            !isPositiveInteger(values.discountValue) ||
            Number(values.discountValue) > 100
        ) {
            errors.discountValue =
                "Enter a whole percentage between 1 and 100";
        }

        if (
            values.maxDiscountAmount.trim() !== "" &&
            !isValidMoney(values.maxDiscountAmount)
        ) {
            errors.maxDiscountAmount =
                "Enter a valid positive maximum discount";
        }
    } else {
        if (!isValidMoney(values.discountValue)) {
            errors.discountValue =
                "Enter a valid positive discount amount";
        }
    }

    if (
        values.minPurchaseAmount.trim() !== "" &&
        !isValidMoney(values.minPurchaseAmount, true)
    ) {
        errors.minPurchaseAmount =
            "Enter a valid non-negative purchase amount";
    }

    // ============================================
    // USAGE LIMITS
    // ============================================

    if (!values.unlimitedUsage) {
        if (!isPositiveInteger(values.usageLimit)) {
            errors.usageLimit =
                "Enter a positive whole number";
        }
    }

    if (!isPositiveInteger(values.perUserLimit)) {
        errors.perUserLimit =
            "Enter a positive whole number";
    }

    if (
        !values.unlimitedUsage &&
        !errors.usageLimit &&
        !errors.perUserLimit &&
        Number(values.perUserLimit) >
        Number(values.usageLimit)
    ) {
        errors.perUserLimit =
            "Per-user limit cannot exceed total usage limit";
    }

    // ============================================
    // EXISTING COUPON RESTRICTIONS
    // ============================================

    if (existingCoupon) {
        const occupiedUsage =
            existingCoupon.usedCount +
            existingCoupon.reservedCount;

        if (
            !values.unlimitedUsage &&
            !errors.usageLimit &&
            Number(values.usageLimit) < occupiedUsage
        ) {
            errors.usageLimit =
                `Usage limit cannot be below ${occupiedUsage}`;
        }

        if (
            occupiedUsage > 0 &&
            !errors.perUserLimit &&
            Number(values.perUserLimit) <
            existingCoupon.perUserLimit
        ) {
            errors.perUserLimit =
                "Per-user limit cannot be reduced after allocations exist";
        }
    }

    // ============================================
    // APPLICABLE COURSES
    // ============================================

    if (values.scope === "specific") {
        const ids = values.applicableCourseIds.map(
            (id) => id.toLowerCase(),
        );

        if (ids.length === 0) {
            errors.applicableCourseIds =
                "Select at least one course";
        } else if (ids.length > 100) {
            errors.applicableCourseIds =
                "Select a maximum of 100 courses";
        } else if (
            ids.some((id) => !OBJECT_ID_PATTERN.test(id))
        ) {
            errors.applicableCourseIds =
                "One or more course IDs are invalid";
        } else if (new Set(ids).size !== ids.length) {
            errors.applicableCourseIds =
                "Duplicate courses are not allowed";
        }
    }

    // ============================================
    // VALIDITY PERIOD
    // ============================================

    const startsAt = new Date(
        values.startsAt,
    ).getTime();

    const expiresAt = new Date(
        values.expiresAt,
    ).getTime();

    if (!Number.isFinite(startsAt)) {
        errors.startsAt =
            "Select a valid start date and time";
    }

    if (!Number.isFinite(expiresAt)) {
        errors.expiresAt =
            "Select a valid expiry date and time";
    }

    if (
        !errors.startsAt &&
        !errors.expiresAt &&
        expiresAt <= startsAt
    ) {
        errors.expiresAt =
            "Expiry must be after the start date";
    }

    const originalExpiry = existingCoupon
        ? new Date(existingCoupon.expiresAt).getTime()
        : undefined;

    // datetime-local inputs use minute precision.
    const expiryChanged =
        originalExpiry === undefined ||
        Math.floor(expiresAt / 60000) !==
        Math.floor(originalExpiry / 60000);

    if (
        !errors.expiresAt &&
        expiryChanged &&
        expiresAt <= now
    ) {
        errors.expiresAt =
            "Expiry date must be in the future";
    }

    return errors;
}