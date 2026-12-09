import {
    ICouponCheckoutService,
    PrepareCouponCheckoutInput,
    PreparedCouponCheckout,
} from "../interfaces/services/ICouponCheckoutService";

import { ICouponEligibilityService } from "../interfaces/services/ICouponEligibilityService";

import { ICouponReservationTransaction } from "../interfaces/services/ICouponReservationTransaction";

import { PaymentAmountPolicy } from "../../domain/policies/PaymentAmountPolicy";

export class CouponCheckoutService
    implements ICouponCheckoutService {
    constructor(
        private readonly _couponEligibilityService:
            ICouponEligibilityService,

        private readonly _couponReservationTransaction:
            ICouponReservationTransaction,
    ) { }

    async prepare(
        input: PrepareCouponCheckoutInput,
    ): Promise<PreparedCouponCheckout> {

        const {
            userId,
            courseId,
            originalAmount,
            couponCode,
        } = input;

        // ============================================
        // VALIDATE ORIGINAL AMOUNT
        // ============================================

        PaymentAmountPolicy.validatePayableAmount(
            originalAmount,
        );

        // ============================================
        // CHECKOUT WITHOUT COUPON
        // ============================================

        if (couponCode === undefined) {
            return {
                originalAmount,
                discountAmount: 0,
                finalAmount: originalAmount,
            };
        }

        // ============================================
        // VALIDATE COUPON ELIGIBILITY
        // ============================================

        const { coupon, pricing } =
            await this._couponEligibilityService.validate(
                userId,
                courseId,
                couponCode,
                originalAmount,
            );

        if (!coupon.couponId) {
            throw new Error("Coupon ID is missing");
        }

        // ============================================
        // VALIDATE CHECKOUT PRICING
        // ============================================

        PaymentAmountPolicy.validatePricing(
            originalAmount,
            pricing.discountAmount,
            pricing.finalAmount,
        );

        // ============================================
        // RESERVE COUPON
        // ============================================

        const reservation =
            await this._couponReservationTransaction.execute({
                couponId: coupon.couponId,

                userId,
                courseId,

                expectedVersion: coupon.version,

                originalAmount:
                    pricing.originalAmount,

                discountAmount:
                    pricing.discountAmount,

                finalAmount:
                    pricing.finalAmount,
            });

        // ============================================
        // RETURN RESERVED CHECKOUT PRICING
        // ============================================

        return {
            originalAmount:
                reservation.originalAmount,

            discountAmount:
                reservation.discountAmount,

            finalAmount:
                reservation.finalAmount,

            reservation,
        };
    }
}