import type {
    AvailableCoupon,
    CouponValidationResult,
} from "./coupon";

export interface AvailableCouponDiscoveryProps {
    coupons: AvailableCoupon[];

    isLoading: boolean;

    errorMessage: string;

    onApply: (couponCode: string) => void;

    onRetry: () => void;
}

export interface CouponCheckoutProps {
    couponCode: string;

    appliedCoupon: CouponValidationResult | null;

    isApplying: boolean;

    errorMessage: string;

    onCodeChange: (value: string) => void;

    onApply: () => void;

    onRemove: () => void;

    discovery: AvailableCouponDiscoveryProps;
}