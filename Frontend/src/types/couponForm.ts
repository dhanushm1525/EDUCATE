import type {
    CouponDiscountType,
    CouponVisibility,
} from "./coupon";

export type CouponFormMode =
    | "create"
    | "edit";

export type CouponScope =
    | "all"
    | "specific";

export interface CouponFormValues {
    code: string;

    description: string;

    visibility: CouponVisibility;

    discountType: CouponDiscountType;

    discountValue: string;

    minPurchaseAmount: string;

    maxDiscountAmount: string;

    unlimitedUsage: boolean;

    usageLimit: string;

    perUserLimit: string;

    scope: CouponScope;

    applicableCourseIds: string[];

    startsAt: string;

    expiresAt: string;

    isActive: boolean;
}

export type CouponFormErrors = Partial<
    Record<keyof CouponFormValues, string>
>;

export type CouponFormFieldChange = <
    K extends keyof CouponFormValues,
>(
    field: K,
    value: CouponFormValues[K],
) => void;