import type {
    CouponRecord,
    CreateCouponInput,
    UpdateCouponInput,
} from "../types/coupon";

import type {
    CouponFormValues,
} from "../types/couponForm";

import {
    paiseToRupees,
    rupeesToPaise,
} from "./coupon";

// ============================================
// DATE CONVERSION
// ============================================

function toLocalDateTime(value: string): string {
    const date = new Date(value);

    const pad = (number: number): string =>
        String(number).padStart(2, "0");

    return (
        `${date.getFullYear()}-` +
        `${pad(date.getMonth() + 1)}-` +
        `${pad(date.getDate())}T` +
        `${pad(date.getHours())}:` +
        `${pad(date.getMinutes())}`
    );
}

// ============================================
// DEFAULT FORM VALUES
// ============================================

export function createDefaultCouponFormValues(
    now: number,
): CouponFormValues {
    const startsAt = new Date(now);

    const expiresAt = new Date(
        now + 7 * 24 * 60 * 60 * 1000,
    );

    return {
        code: "",
        description: "",

        visibility: "private",

        discountType: "percentage",
        discountValue: "",

        minPurchaseAmount: "0",
        maxDiscountAmount: "",

        unlimitedUsage: false,
        usageLimit: "100",
        perUserLimit: "1",

        scope: "all",
        applicableCourseIds: [],

        startsAt: toLocalDateTime(
            startsAt.toISOString(),
        ),

        expiresAt: toLocalDateTime(
            expiresAt.toISOString(),
        ),

        isActive: true,
    };
}

// ============================================
// COUPON RECORD TO FORM
// ============================================

export function toCouponFormValues(
    coupon: CouponRecord,
): CouponFormValues {
    return {
        code: coupon.code,

        description: coupon.description ?? "",

        visibility: coupon.visibility,

        discountType: coupon.discountType,

        discountValue: String(
            coupon.discountType === "percentage"
                ? coupon.discountValue
                : paiseToRupees(coupon.discountValue),
        ),

        minPurchaseAmount: String(
            paiseToRupees(coupon.minPurchaseAmount),
        ),

        maxDiscountAmount:
            coupon.maxDiscountAmount === undefined
                ? ""
                : String(
                    paiseToRupees(coupon.maxDiscountAmount),
                ),

        unlimitedUsage:
            coupon.usageLimit === undefined,

        usageLimit:
            coupon.usageLimit === undefined
                ? ""
                : String(coupon.usageLimit),

        perUserLimit: String(coupon.perUserLimit),

        scope:
            coupon.applicableCourseIds.length === 0
                ? "all"
                : "specific",

        applicableCourseIds: [
            ...coupon.applicableCourseIds,
        ],

        startsAt: toLocalDateTime(coupon.startsAt),

        expiresAt: toLocalDateTime(coupon.expiresAt),

        isActive: coupon.isActive,
    };
}

// ============================================
// FORM VALUE CONVERSION
// ============================================

function getDiscountValue(
    values: CouponFormValues,
): number {
    return values.discountType === "percentage"
        ? Number(values.discountValue)
        : rupeesToPaise(
            Number(values.discountValue),
        );
}

function getMaximumDiscount(
    values: CouponFormValues,
): number | undefined {
    if (
        values.discountType !== "percentage" ||
        values.maxDiscountAmount.trim() === ""
    ) {
        return undefined;
    }

    return rupeesToPaise(
        Number(values.maxDiscountAmount),
    );
}

function getUsageLimit(
    values: CouponFormValues,
): number | undefined {
    return values.unlimitedUsage
        ? undefined
        : Number(values.usageLimit);
}

function getApplicableCourseIds(
    values: CouponFormValues,
): string[] {
    return values.scope === "all"
        ? []
        : values.applicableCourseIds.map(
            (id) => id.toLowerCase(),
        );
}

// ============================================
// CREATE COUPON PAYLOAD
// ============================================

export function toCreateCouponInput(
    values: CouponFormValues,
): CreateCouponInput {
    return {
        code: values.code.trim().toUpperCase(),

        description:
            values.description.trim() || undefined,

        visibility: values.visibility,

        discountType: values.discountType,

        discountValue: getDiscountValue(values),

        minPurchaseAmount: rupeesToPaise(
            Number(values.minPurchaseAmount || "0"),
        ),

        maxDiscountAmount:
            getMaximumDiscount(values),

        usageLimit: getUsageLimit(values),

        perUserLimit: Number(values.perUserLimit),

        applicableCourseIds:
            getApplicableCourseIds(values),

        startsAt: new Date(
            values.startsAt,
        ).toISOString(),

        expiresAt: new Date(
            values.expiresAt,
        ).toISOString(),

        isActive: values.isActive,
    };
}

// ============================================
// COMPARE COURSE IDS
// ============================================

function haveSameCourseIds(
    first: string[],
    second: string[],
): boolean {
    if (first.length !== second.length) {
        return false;
    }

    const normalized = new Set(
        first.map((id) => id.toLowerCase()),
    );

    return second.every(
        (id) => normalized.has(id.toLowerCase()),
    );
}

// ============================================
// UPDATE COUPON PAYLOAD
// ============================================

export function toUpdateCouponInput(
    values: CouponFormValues,
    coupon: CouponRecord,
): UpdateCouponInput {
    const update: UpdateCouponInput = {};

    const description = values.description.trim();

    if (
        description !== (coupon.description ?? "")
    ) {
        update.description = description;
    }

    if (values.visibility !== coupon.visibility) {
        update.visibility = values.visibility;
    }

    if (values.discountType !== coupon.discountType) {
        update.discountType = values.discountType;
    }

    const discountValue = getDiscountValue(values);

    if (
        discountValue !== coupon.discountValue ||
        values.discountType !== coupon.discountType
    ) {
        update.discountValue = discountValue;
    }

    const minPurchaseAmount = rupeesToPaise(
        Number(values.minPurchaseAmount || "0"),
    );

    if (
        minPurchaseAmount !== coupon.minPurchaseAmount
    ) {
        update.minPurchaseAmount = minPurchaseAmount;
    }

    const maxDiscountAmount =
        getMaximumDiscount(values);

    if (
        maxDiscountAmount !== coupon.maxDiscountAmount
    ) {
        update.maxDiscountAmount =
            maxDiscountAmount ?? null;
    }

    const usageLimit = getUsageLimit(values);

    if (usageLimit !== coupon.usageLimit) {
        update.usageLimit = usageLimit ?? null;
    }

    const perUserLimit = Number(values.perUserLimit);

    if (perUserLimit !== coupon.perUserLimit) {
        update.perUserLimit = perUserLimit;
    }

    const applicableCourseIds =
        getApplicableCourseIds(values);

    if (
        !haveSameCourseIds(
            applicableCourseIds,
            coupon.applicableCourseIds,
        )
    ) {
        update.applicableCourseIds =
            applicableCourseIds;
    }

    if (
        values.startsAt !==
        toLocalDateTime(coupon.startsAt)
    ) {
        update.startsAt = new Date(
            values.startsAt,
        ).toISOString();
    }

    if (
        values.expiresAt !==
        toLocalDateTime(coupon.expiresAt)
    ) {
        update.expiresAt = new Date(
            values.expiresAt,
        ).toISOString();
    }

    return update;
}