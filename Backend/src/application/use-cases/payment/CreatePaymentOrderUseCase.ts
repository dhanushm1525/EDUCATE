import { randomUUID } from "crypto";

import {
    CreatePaymentOrderResult,
    ICreatePaymentOrderUseCase,
} from "../../interfaces/payment/ICreatePaymentOrderUseCase";

import { IPaidCourseEligibilityService } from "../../interfaces/services/IPaidCourseEligibilityService";

import {
    ICouponCheckoutService,
    PreparedCouponCheckout,
} from "../../interfaces/services/ICouponCheckoutService";

import { IPaymentOrderService } from "../../interfaces/services/IPaymentOrderService";

import { IPaymentRecoveryService } from "../../interfaces/services/IPaymentRecoveryService";

import { PaymentOrderCreationError } from "../../errors/PaymentOrderCreationError";

import { PaymentOrderFailureStage } from "../../../shared/enums/PaymentOrderFailureStage";

export class CreatePaymentOrderUseCase
    implements ICreatePaymentOrderUseCase {
    constructor(
        private readonly _paidCourseEligibilityService:
            IPaidCourseEligibilityService,

        private readonly _couponCheckoutService:
            ICouponCheckoutService,

        private readonly _paymentOrderService:
            IPaymentOrderService,

        private readonly _paymentRecoveryService:
            IPaymentRecoveryService,

        private readonly _razorpayKeyId: string,
    ) { }

    async execute(
        userId: string,
        courseId: string,
        couponCode?: string,
    ): Promise<CreatePaymentOrderResult> {

        // ============================================
        // VALIDATE COURSE PURCHASE ELIGIBILITY
        // ============================================

        const { course, amount } =
            await this._paidCourseEligibilityService.validate(
                userId,
                courseId,
            );

        if (!course.courseId) {
            throw new Error("Course ID is missing");
        }

        let checkout: PreparedCouponCheckout | undefined;

        let receipt: string | undefined;

        let orderCreationStarted = false;

        try {

            // ============================================
            // PREPARE CHECKOUT
            // ============================================

            checkout =
                await this._couponCheckoutService.prepare({
                    userId,
                    courseId: course.courseId,
                    originalAmount: amount,
                    couponCode,
                });

            // ============================================
            // PREPARE ORDER RECEIPT
            // ============================================

            receipt = checkout.reservation?.redemptionId
                ? `cp_${checkout.reservation.redemptionId}`
                : randomUUID();

            // ============================================
            // CREATE PAYMENT ORDER
            // ============================================

            orderCreationStarted = true;

            const order =
                await this._paymentOrderService.create({
                    userId,
                    courseId: course.courseId,
                    checkout,
                    receipt,
                });

            // ============================================
            // RETURN CHECKOUT DETAILS
            // ============================================

            return {
                ...order,

                razorpayKeyId:
                    this._razorpayKeyId,
            };

        } catch (error) {

            // ============================================
            // RECOVER FAILED CHECKOUT
            // ============================================

            if (checkout || orderCreationStarted) {

                const orderError =
                    error instanceof PaymentOrderCreationError
                        ? error
                        : undefined;

                const stage =
                    orderError?.stage ??
                    (
                        orderCreationStarted
                            ? PaymentOrderFailureStage.GATEWAY_REQUEST
                            : PaymentOrderFailureStage.PRE_GATEWAY
                    );

                try {

                    await this._paymentRecoveryService.recover({
                        userId,
                        courseId: course.courseId,

                        redemptionId:
                            checkout?.reservation?.redemptionId,

                        receipt:
                            orderError?.receipt ?? receipt,

                        razorpayOrderId:
                            orderError?.razorpayOrderId,

                        stage,
                    });

                } catch {
                    // Recovery must not replace
                    // the original checkout failure.
                }
            }

            // Preserve existing application error handling.

            if (error instanceof PaymentOrderCreationError) {
                throw error.originalError;
            }

            throw error;
        }
    }
}