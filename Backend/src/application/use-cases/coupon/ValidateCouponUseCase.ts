import { IValidateCouponUseCase } from "../../interfaces/coupon/IValidateCouponUseCase";

import { ValidateCouponDTO } from "../../dtos/coupon/ValidateCouponDTO";

import { CouponValidationResponseDTO } from "../../dtos/coupon/CouponValidationResponseDTO";

import { IPaidCourseEligibilityService } from "../../interfaces/services/IPaidCourseEligibilityService";

import { ICouponEligibilityService } from "../../interfaces/services/ICouponEligibilityService";

export class ValidateCouponUseCase
    implements IValidateCouponUseCase {
    constructor(
        private readonly _paidCourseEligibilityService: IPaidCourseEligibilityService,
        private readonly _couponEligibilityService: ICouponEligibilityService,
    ) { }

    async execute(
        userId: string,
        data: ValidateCouponDTO,
    ): Promise<CouponValidationResponseDTO> {
        // 1. Validate course purchase eligibility.
        const { course, amount } =
            await this._paidCourseEligibilityService.validate(
                userId,
                data.courseId,
            );

        if (!course.courseId) {
            throw new Error(
                "Course ID is missing",
            );
        }

        // 2. Validate coupon and calculate discount.
        const { coupon, pricing } =
            await this._couponEligibilityService.validate(
                userId,
                course.courseId,
                data.couponCode,
                amount,
            );

        if (!coupon.couponId) {
            throw new Error(
                "Coupon ID is missing",
            );
        }

        // 3. Return pricing preview.
        return {
            couponId: coupon.couponId,
            couponCode: coupon.code,
            courseId: course.courseId,

            discountType: coupon.discountType,
            discountValue: coupon.discountValue,

            originalAmount: pricing.originalAmount,
            discountAmount: pricing.discountAmount,
            finalAmount: pricing.finalAmount,

            currency: "INR",
        };
    }
}