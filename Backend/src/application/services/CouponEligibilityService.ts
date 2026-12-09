import {
    ICouponEligibilityService,
    EligibleCoupon,
} from "../interfaces/services/ICouponEligibilityService";

import { ICouponRepository } from "../../domain/repositories/couponRepositories/ICouponRepository";

import { ICouponRedemptionRepository } from "../../domain/repositories/couponRepositories/ICouponRedemptionRepository";

import { CouponPolicy } from "../../domain/policies/CouponPolicy";

import { CouponDiscountPolicy } from "../../domain/policies/CouponDiscountPolicy";

import { AppError } from "../../shared/errors/AppError";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";
import { PaymentAmountPolicy } from "../../domain/policies/PaymentAmountPolicy";

export class CouponEligibilityService
    implements ICouponEligibilityService {
    constructor(
        private readonly _couponRepository: ICouponRepository,
        private readonly _couponRedemptionRepository: ICouponRedemptionRepository,
    ) { }

    async validate(
        userId: string,
        courseId: string,
        couponCode: string,
        purchaseAmount: number,
    ): Promise<EligibleCoupon> {
        // 1. Normalize and validate coupon code.
        const normalizedCode =
            CouponPolicy.normalizeCode(couponCode);

        CouponPolicy.validateCode(normalizedCode);

        // 2. Find coupon.
        const coupon =
            await this._couponRepository.findByCode(
                normalizedCode,
            );

        if (!coupon) {
            throw new AppError(
                "Invalid coupon code",
                HttpStatusCode.NOT_FOUND,
            );
        }

        if (!coupon.couponId) {
            throw new Error(
                "Coupon ID is missing",
            );
        }

        // 3. Count existing reservations and redemptions.
        const userUsageCount =
            await this._couponRedemptionRepository
                .countActiveUsageByUser(
                    coupon.couponId,
                    userId,
                );

        // 4. Validate coupon eligibility.
        CouponPolicy.validateEligibility(
            coupon,
            courseId,
            purchaseAmount,
            userUsageCount,
        );

        // 5. Calculate discount.
        const pricing =
            CouponDiscountPolicy.calculate(
                coupon,
                purchaseAmount,
            );

        // 6. Reject coupons that provide no discount.
        if (pricing.discountAmount <= 0) {
            throw new AppError(
                "This coupon does not provide a discount for this course",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        PaymentAmountPolicy.validatePricing(
            pricing.originalAmount,
            pricing.discountAmount,
            pricing.finalAmount,
        );

        return {
            coupon,
            pricing,
        };

       
    }
}