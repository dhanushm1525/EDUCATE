import { CouponRedemption } from "../../../domain/entities/CouponRedemption";

export interface PrepareCouponCheckoutInput {
    userId: string;
    courseId: string;
    originalAmount: number;
    couponCode?: string;
}

export interface PreparedCouponCheckout {
    originalAmount: number;
    discountAmount: number;
    finalAmount: number;
    reservation?: CouponRedemption;
}

export interface ICouponCheckoutService {
    prepare(
        input: PrepareCouponCheckoutInput,
    ): Promise<PreparedCouponCheckout>;
}