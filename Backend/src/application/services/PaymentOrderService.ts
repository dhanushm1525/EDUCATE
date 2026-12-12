import {
    Payment,
    PaymentStatus,
} from "../../domain/entities/Payment";

import { IPaymentRepository } from "../../domain/repositories/paymentRepositories/IPaymentRepository";

import { IPaymentOrderGateway } from "../interfaces/services/IPaymentOrderGateway";

import { ICouponPaymentTransaction } from "../interfaces/services/ICouponPaymentTransaction";

import {
    IPaymentOrderService,
    CreatePaymentOrderInput,
    CreatedPaymentOrder,
} from "../interfaces/services/IPaymentOrderService";

import { PaymentAmountPolicy } from "../../domain/policies/PaymentAmountPolicy";

import { CouponRedemptionStatus } from "../../shared/enums/CouponRedemptionStatus";

import { PaymentOrderFailureStage } from "../../shared/enums/PaymentOrderFailureStage";

import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";

import { PaymentOrderCreationError } from "../errors/PaymentOrderCreationError";

export class PaymentOrderService
    implements IPaymentOrderService {

    constructor(
        private readonly _paymentGateway:
            IPaymentOrderGateway,

        private readonly _paymentRepository:
            IPaymentRepository,

        private readonly _couponPaymentTransaction:
            ICouponPaymentTransaction,
    ) { }

    async create(
        input: CreatePaymentOrderInput,
    ): Promise<CreatedPaymentOrder> {

        const {
            checkout,
            receipt,
        } = input;

        let stage =
            PaymentOrderFailureStage.PRE_GATEWAY;

        let razorpayOrderId: string | undefined;

        try {

            // ============================================
            // VALIDATE CHECKOUT
            // ============================================

            this._validateCheckout(input);

            const currency = "INR";

            // ============================================
            // CREATE RAZORPAY ORDER
            // ============================================

            stage =
                PaymentOrderFailureStage.GATEWAY_REQUEST;

            const razorpayOrder =
                await this._paymentGateway.createOrder(
                    checkout.finalAmount,
                    currency,
                    receipt,
                );

            razorpayOrderId = razorpayOrder.id;

            // ============================================
            // VALIDATE GATEWAY RESPONSE
            // ============================================

            if (
                !razorpayOrder.id ||
                razorpayOrder.amount !==
                checkout.finalAmount ||
                razorpayOrder.currency !== currency ||
                razorpayOrder.receipt !== receipt
            ) {
                throw new Error(
                    "Razorpay order details do not match checkout",
                );
            }

            // ============================================
            // PERSIST PAYMENT
            // ============================================

            stage =
                PaymentOrderFailureStage.PAYMENT_PERSISTENCE;

            const payment =
                await this._persistPayment(
                    input,
                    razorpayOrder.id,
                    currency,
                );

            // ============================================
            // RETURN CREATED ORDER
            // ============================================

            return {
                payment,

                razorpayOrderId:
                    razorpayOrder.id,

                amount:
                    checkout.finalAmount,

                currency,
            };

        } catch (error) {

            throw new PaymentOrderCreationError(
                stage,
                error,
                receipt,
                razorpayOrderId,
            );
        }
    }

    // ============================================
    // VALIDATE CHECKOUT
    // ============================================

    private _validateCheckout(
        input: CreatePaymentOrderInput,
    ): void {

        const {
            userId,
            courseId,
            checkout,
            receipt,
        } = input;

        const {
            originalAmount,
            discountAmount,
            finalAmount,
            reservation,
        } = checkout;

        PaymentAmountPolicy.validatePricing(
            originalAmount,
            discountAmount,
            finalAmount,
        );

        if (reservation) {

            if (!reservation.redemptionId) {
                throw new Error(
                    "Coupon reservation ID is missing",
                );
            }

            if (
                reservation.status !==
                CouponRedemptionStatus.RESERVED ||

                reservation.paymentId !== undefined ||

                reservation.userId !== userId ||

                reservation.courseId !== courseId ||

                reservation.originalAmount !== originalAmount ||

                reservation.discountAmount !== discountAmount ||

                reservation.finalAmount !== finalAmount ||

                discountAmount <= 0
            ) {
                throw new Error(
                    "Coupon reservation does not match checkout",
                );
            }

            if (
                receipt !==
                `cp_${reservation.redemptionId}`
            ) {
                throw new Error(
                    "Invalid coupon payment receipt",
                );
            }

        } else if (discountAmount !== 0) {

            throw new Error(
                "Discounted checkout requires a coupon reservation",
            );
        }

        if (
            !receipt.trim() ||
            receipt.length > 40
        ) {
            throw new Error(
                "Invalid payment order receipt",
            );
        }
    }

    // ============================================
    // PERSIST PAYMENT
    // ============================================

    private async _persistPayment(
        input: CreatePaymentOrderInput,
        razorpayOrderId: string,
        currency: string,
    ): Promise<Payment> {

        const {
            userId,
            courseId,
            checkout,
        } = input;

        const {
            originalAmount,
            finalAmount,
            reservation,
        } = checkout;

        // ============================================
        // COUPON PAYMENT
        // ============================================

        if (reservation) {

            if (!reservation.redemptionId) {
                throw new Error(
                    "Coupon reservation ID is missing",
                );
            }

            return this._couponPaymentTransaction.execute({
                redemptionId:
                    reservation.redemptionId,

                userId,
                courseId,
                razorpayOrderId,

                amount: finalAmount,

                currency,
            });
        }

        // ============================================
        // NORMAL COURSE PAYMENT
        // ============================================

        const now = new Date();

        const payment: Payment = {
            userId,

            sourceType: RevenueSourceType.COURSE,

            sourceId: courseId,

            courseId,

            razorpayOrderId,

            originalAmount,

            discountAmount: 0,

            amount: finalAmount,

            currency,

            status: PaymentStatus.CREATED,

            createdAt: now,

            updatedAt: now,
        };

        return this._paymentRepository.create(
            payment,
        );
    }
}