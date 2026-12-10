import {
    ICouponEligibilityService,
    IAvailableCouponService,
    EligibleCoupon,
} from "../interfaces/services/ICouponEligibilityService";

import { Coupon } from "../../domain/entities/Coupon";

import { ICouponRepository } from "../../domain/repositories/couponRepositories/ICouponRepository";

import { ICouponRedemptionRepository } from "../../domain/repositories/couponRepositories/ICouponRedemptionRepository";

import { CouponPolicy } from "../../domain/policies/CouponPolicy";

import { CouponDiscountPolicy } from "../../domain/policies/CouponDiscountPolicy";

import { PaymentAmountPolicy } from "../../domain/policies/PaymentAmountPolicy";

import { AppError } from "../../shared/errors/AppError";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class CouponEligibilityService
    implements
    ICouponEligibilityService,
    IAvailableCouponService {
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
        const normalizedCode =
            CouponPolicy.normalizeCode(couponCode);

        CouponPolicy.validateCode(normalizedCode);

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

        const userUsageCount =
            await this._couponRedemptionRepository
                .countActiveUsageByUser(
                    coupon.couponId,
                    userId,
                );

        return this.evaluateCoupon(
            coupon,
            courseId,
            purchaseAmount,
            userUsageCount,
            new Date(),
        );
    }

    async getAvailableCoupons(
        userId: string,
        courseId: string,
        purchaseAmount: number,
    ): Promise<EligibleCoupon[]> {
        const now = new Date();

        const candidates =
            await this._couponRepository
                .findPublicCandidates({
                    courseId,
                    purchaseAmount,
                    now,
                });

        const publicCoupons = candidates.filter(
            (coupon) =>
                CouponPolicy.isPubliclyDiscoverable(
                    coupon,
                ),
        );

        if (publicCoupons.length === 0) {
            return [];
        }

        const couponIds = publicCoupons.map(
            (coupon) => {
                if (!coupon.couponId) {
                    throw new Error(
                        "Coupon ID is missing",
                    );
                }

                return coupon.couponId;
            },
        );

        const usageRecords =
            await this._couponRedemptionRepository
                .countActiveUsageByUserForCoupons(
                    couponIds,
                    userId,
                );

        const usageMap = new Map<string, number>(
            usageRecords.map((record) => [
                record.couponId,
                record.usageCount,
            ]),
        );

        const availableCoupons: EligibleCoupon[] = [];

        for (const coupon of publicCoupons) {
            if (!coupon.couponId) {
                throw new Error(
                    "Coupon ID is missing",
                );
            }

            const userUsageCount =
                usageMap.get(coupon.couponId) ?? 0;

            try {
                const eligibleCoupon =
                    this.evaluateCoupon(
                        coupon,
                        courseId,
                        purchaseAmount,
                        userUsageCount,
                        now,
                    );

                availableCoupons.push(
                    eligibleCoupon,
                );
            } catch (error) {
                if (
                    error instanceof AppError &&
                    (
                        error.statusCode ===
                        HttpStatusCode.BAD_REQUEST ||
                        error.statusCode ===
                        HttpStatusCode.CONFLICT
                    )
                ) {
                    continue;
                }

                throw error;
            }
        }

        return availableCoupons.sort(
            (first, second) =>
                second.pricing.discountAmount -
                first.pricing.discountAmount ||
                first.coupon.expiresAt.getTime() -
                second.coupon.expiresAt.getTime() ||
                first.coupon.code.localeCompare(
                    second.coupon.code,
                ),
        );
    }

    private evaluateCoupon(
        coupon: Coupon,
        courseId: string,
        purchaseAmount: number,
        userUsageCount: number,
        now: Date,
    ): EligibleCoupon {
        CouponPolicy.validateEligibility(
            coupon,
            courseId,
            purchaseAmount,
            userUsageCount,
            now,
        );

        const pricing =
            CouponDiscountPolicy.calculate(
                coupon,
                purchaseAmount,
            );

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