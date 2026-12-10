import { IGetAvailableCouponsUseCase } from "../../interfaces/coupon/IGetAvailableCouponsUseCase";

import { AvailableCouponResponseDTO } from "../../dtos/coupon/AvailableCouponResponseDTO";

import { IPaidCourseEligibilityService } from "../../interfaces/services/IPaidCourseEligibilityService";

import { IAvailableCouponService } from "../../interfaces/services/ICouponEligibilityService";

export class GetAvailableCouponsUseCase
    implements IGetAvailableCouponsUseCase {
    constructor(
        private readonly _paidCourseEligibilityService: IPaidCourseEligibilityService,
        private readonly _availableCouponService: IAvailableCouponService,
    ) { }

    async execute(
        userId: string,
        courseId: string,
    ): Promise<AvailableCouponResponseDTO[]> {
        const { course, amount } =
            await this._paidCourseEligibilityService
                .validate(
                    userId,
                    courseId,
                );

        if (!course.courseId) {
            throw new Error(
                "Course ID is missing",
            );
        }

        const eligibleCoupons =
            await this._availableCouponService
                .getAvailableCoupons(
                    userId,
                    course.courseId,
                    amount,
                );

        return eligibleCoupons.map(
            ({ coupon, pricing }) => {
                if (!coupon.couponId) {
                    throw new Error(
                        "Coupon ID is missing",
                    );
                }

                return {
                    couponId: coupon.couponId,
                    couponCode: coupon.code,
                    courseId: course.courseId!,

                    description: coupon.description,

                    discountType: coupon.discountType,
                    discountValue: coupon.discountValue,

                    originalAmount: pricing.originalAmount,
                    discountAmount: pricing.discountAmount,
                    finalAmount: pricing.finalAmount,

                    currency: "INR",

                    expiresAt:
                        coupon.expiresAt.toISOString(),
                };
            },
        );
    }
}