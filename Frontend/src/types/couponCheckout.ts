import type {
    CouponValidationResult,
} from "./coupon";

export interface CouponCheckoutProps {
    couponCode: string;

    appliedCoupon: CouponValidationResult | null;

    isApplying: boolean;

    errorMessage: string;

    onCodeChange: (value: string) => void;

    onApply: () => void;

    onRemove: () => void;
}