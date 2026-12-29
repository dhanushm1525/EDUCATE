import {
    IVerifySubscriptionPaymentUseCase,
    VerifySubscriptionPaymentInput,
} from "../../interfaces/subscription/IVerifySubscriptionPaymentUseCase";

import {
    ISubscriptionPurchaseTransaction,
    SubscriptionPurchaseResult,
} from "../../interfaces/services/ISubscriptionPurchaseTransaction";

import { IPaymentVerificationGateway } from "../../interfaces/services/IPaymentVerificationGateway";

import { IPaymentRepository } from "../../../domain/repositories/paymentRepositories/IPaymentRepository";

import { PaymentStatus } from "../../../domain/entities/Payment";

import { RevenueSourceType } from "../../../shared/enums/RevenueSourceType";

import { PaymentMethod } from "../../../shared/enums/PaymentMethod";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

// ============================================
// VERIFY SUBSCRIPTION PAYMENT USE CASE
// ============================================

export class VerifySubscriptionPaymentUseCase
    implements IVerifySubscriptionPaymentUseCase {
    constructor(
        private readonly _paymentRepository:
            IPaymentRepository,

        private readonly _paymentGateway:
            IPaymentVerificationGateway,

        private readonly _subscriptionPurchaseTransaction:
            ISubscriptionPurchaseTransaction,
    ) { }

    async execute(
        userId: string,

        input: VerifySubscriptionPaymentInput,
    ): Promise<SubscriptionPurchaseResult> {
        // ============================================
        // VALIDATE PAYMENT REFERENCES
        // ============================================

        if (
            typeof input.razorpayOrderId !== "string" ||
            !/^order_[a-zA-Z0-9]+$/.test(input.razorpayOrderId) ||
            typeof input.razorpayPaymentId !== "string" ||
            !/^pay_[a-zA-Z0-9]+$/.test(input.razorpayPaymentId) ||
            typeof input.razorpaySignature !== "string" ||
            !/^[a-fA-F0-9]{64}$/.test(input.razorpaySignature)
        ) {
            throw new AppError(
                "Invalid subscription payment verification details",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        // ============================================
        // FIND LOCAL PAYMENT
        // ============================================

        const payment =
            await this._paymentRepository.findByRazorpayOrderId(
                input.razorpayOrderId,
            );

        if (!payment || !payment.paymentId) {
            throw new AppError(
                "Subscription payment not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        // ============================================
        // VALIDATE PAYMENT OWNERSHIP
        // ============================================

        if (payment.userId !== userId) {
            throw new AppError(
                "You are not authorized to verify this payment",
                HttpStatusCode.FORBIDDEN,
            );
        }

        // ============================================
        // VALIDATE PAYMENT SOURCE
        // ============================================

        if (
            payment.sourceType !==
            RevenueSourceType.SUBSCRIPTION
        ) {
            throw new AppError(
                "Payment is not a subscription purchase",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // VALIDATE PAYMENT METHOD
        // ============================================

        if (
            payment.paymentMethod === PaymentMethod.WALLET ||
            !payment.razorpayOrderId
        ) {
            throw new AppError(
                "Payment is not a Razorpay subscription purchase",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // VERIFY PAYMENT SIGNATURE
        // ============================================

        const isSignatureValid =
            this._paymentGateway.verifyPaymentSignature(
                payment.razorpayOrderId,

                input.razorpayPaymentId,

                input.razorpaySignature,
            );

        if (!isSignatureValid) {
            throw new AppError(
                "Invalid payment signature",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        // ============================================
        // VALIDATE EXISTING PAYMENT REFERENCE
        // ============================================

        if (
            payment.razorpayPaymentId &&
            payment.razorpayPaymentId !== input.razorpayPaymentId
        ) {
            throw new AppError(
                "Subscription order is linked to another payment",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // VALIDATE PAYMENT STATUS
        // ============================================

        if (
            payment.status !== PaymentStatus.CREATED &&
            payment.status !== PaymentStatus.PROCESSING &&
            payment.status !== PaymentStatus.PAID &&
            payment.status !== PaymentStatus.ABANDONED
        ) {
            throw new AppError(
                "Subscription payment is not eligible for verification",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // FETCH TRUSTED PAYMENT DETAILS
        // ============================================

        const capturedPayment =
            await this._paymentGateway.fetchPayment(
                input.razorpayPaymentId,
            );

        // ============================================
        // VALIDATE GATEWAY PAYMENT DETAILS
        // ============================================

        if (
            capturedPayment.id !== input.razorpayPaymentId ||
            capturedPayment.order_id !== payment.razorpayOrderId ||
            capturedPayment.amount !== payment.amount ||
            capturedPayment.currency !== payment.currency
        ) {
            throw new AppError(
                "Payment details do not match the subscription order",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (capturedPayment.status !== "captured") {
            throw new AppError(
                "Subscription payment has not been captured",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // COMPLETE SUBSCRIPTION PURCHASE
        // ============================================

        try {
            return await this._subscriptionPurchaseTransaction.confirmRazorpay({
                paymentRecordId:
                    payment.paymentId,

                userId,

                capturedPayment,
            });
        } catch (error: unknown) {
            // ============================================
            // RECORD LATE CAPTURE AFTER CANCELLATION
            // ============================================

            const recorded =
                await this._paymentRepository.recordAbandonedCapture(
                    payment.paymentId,

                    capturedPayment.id,
                );

            if (recorded) {
                throw new AppError(
                    "Payment was captured after checkout cancellation and requires refund reconciliation",

                    HttpStatusCode.CONFLICT,
                );
            }

            throw error;
        }
    }
}