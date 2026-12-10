import { Coupon } from "../../../domain/entities/Coupon";

import { CouponDiscountResult } from "../../../domain/policies/CouponDiscountPolicy";

export interface EligibleCoupon {
    coupon: Coupon;
    pricing: CouponDiscountResult;
}

export interface ICouponEligibilityService {
    validate(
        userId: string,
        courseId: string,
        couponCode: string,
        purchaseAmount: number,
    ): Promise<EligibleCoupon>;
}

export interface IAvailableCouponService {
    getAvailableCoupons(
        userId: string,
        courseId: string,
        purchaseAmount: number,
    ): Promise<EligibleCoupon[]>;
}