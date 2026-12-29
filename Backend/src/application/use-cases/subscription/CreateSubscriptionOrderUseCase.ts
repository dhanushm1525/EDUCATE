import { randomUUID } from "node:crypto";

import {
    ICreateSubscriptionOrderUseCase,
    CreateSubscriptionOrderInput,
    CreateSubscriptionOrderResult,
} from "../../interfaces/subscription/ICreateSubscriptionOrderUseCase";

import { IPaymentOrderGateway } from "../../interfaces/services/IPaymentOrderGateway";

import { ISubscriptionPlanRepository } from "../../../domain/repositories/subscriptionRepositories/ISubscriptionPlanRepository";

import { IPaymentRepository } from "../../../domain/repositories/paymentRepositories/IPaymentRepository";

import { IUserRepository } from "../../../domain/repositories/userRepositories/IUserRepository";

import {
    PaymentStatus,
    RazorpaySubscriptionPayment,
} from "../../../domain/entities/Payment";

import { SubscriptionPolicy } from "../../../domain/policies/SubscriptionPolicy";

import { RevenueSourceType } from "../../../shared/enums/RevenueSourceType";

import { PaymentMethod } from "../../../shared/enums/PaymentMethod";

import { UserRole } from "../../../shared/enums/UserRole";

import { UserStatus } from "../../../shared/enums/UserStatus";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

// ============================================
// CREATE SUBSCRIPTION ORDER USE CASE
// ============================================

export class CreateSubscriptionOrderUseCase
    implements ICreateSubscriptionOrderUseCase {
    constructor(
        private readonly _subscriptionPlanRepository:
            ISubscriptionPlanRepository,

        private readonly _paymentRepository:
            IPaymentRepository,

        private readonly _userRepository:
            IUserRepository,

        private readonly _paymentGateway:
            IPaymentOrderGateway,

        private readonly _razorpayKeyId: string,
    ) { }

    async execute(
        input: CreateSubscriptionOrderInput,
    ): Promise<CreateSubscriptionOrderResult> {
        const {
            userId,

            planId,

            expectedAmount,
        } = input;

        // ============================================
        // VALIDATE INPUT
        // ============================================

        const objectIdPattern = /^[a-f\d]{24}$/i;

        if (
            typeof userId !== "string" ||
            !objectIdPattern.test(userId) ||
            typeof planId !== "string" ||
            !objectIdPattern.test(planId)
        ) {
            throw new AppError(
                "Invalid subscription checkout identity",

                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            !SubscriptionPolicy.isValidPrice(
                expectedAmount,
            )
        ) {
            throw new AppError(
                "Invalid expected subscription price",

                HttpStatusCode.BAD_REQUEST,
            );
        }

        // ============================================
        // VALIDATE LEARNER
        // ============================================

        const user =
            await this._userRepository.findById(
                userId,
            );

        if (!user) {
            throw new AppError(
                "User not found",

                HttpStatusCode.NOT_FOUND,
            );
        }

        if (
            user.status !== UserStatus.ACTIVE ||
            !user.isVerified ||
            (
                user.role !== UserRole.STUDENT &&
                user.role !== UserRole.TEACHER
            )
        ) {
            throw new AppError(
                "Your account is not eligible for subscription purchases",

                HttpStatusCode.FORBIDDEN,
            );
        }

        // ============================================
        // FIND SUBSCRIPTION PLAN
        // ============================================

        const plan =
            await this._subscriptionPlanRepository.findById(
                planId,
            );

        if (!plan || !plan.isActive) {
            throw new AppError(
                "Subscription plan is unavailable",

                HttpStatusCode.NOT_FOUND,
            );
        }

        if (!plan.planId) {
            throw new Error(
                "Subscription plan ID is missing",
            );
        }

        // ============================================
        // VALIDATE SERVER-CALCULATED PRICE
        // ============================================

        if (
            !SubscriptionPolicy.isValidPrice(plan.price) ||
            plan.currency !== "INR"
        ) {
            throw new Error(
                "Subscription plan pricing is invalid",
            );
        }

        if (plan.price !== expectedAmount) {
            throw new AppError(
                "Subscription price has changed. Please refresh and try again.",

                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // CREATE RAZORPAY ORDER
        // ============================================

        const currency = "INR";

        const receipt = `sub_${randomUUID()}`;

        const order =
            await this._paymentGateway.createOrder(
                plan.price,

                currency,

                receipt,
            );

        // ============================================
        // VALIDATE GATEWAY RESPONSE
        // ============================================

        if (
            typeof order.id !== "string" ||
            !order.id.trim() ||
            order.amount !== plan.price ||
            order.currency !== currency ||
            order.receipt !== receipt
        ) {
            throw new Error(
                "Razorpay order does not match the subscription checkout",
            );
        }

        // ============================================
        // PREPARE SUBSCRIPTION PAYMENT
        // ============================================

        const now = new Date();

        const payment: RazorpaySubscriptionPayment = {
            userId,

            sourceType:
                RevenueSourceType.SUBSCRIPTION,

            sourceId:
                plan.planId,

            subscriptionBillingPeriod:
                plan.billingPeriod,

            paymentMethod:
                PaymentMethod.RAZORPAY,

            razorpayOrderId:
                order.id,

            originalAmount:
                plan.price,

            discountAmount: 0,

            amount:
                plan.price,

            currency,

            status:
                PaymentStatus.CREATED,

            createdAt: now,

            updatedAt: now,
        };

        // ============================================
        // PERSIST SUBSCRIPTION PAYMENT
        // ============================================

        const createdPayment =
            await this._paymentRepository.create(
                payment,
            );

        if (!createdPayment.paymentId) {
            throw new Error(
                "Failed to persist subscription payment",
            );
        }

        // ============================================
        // RETURN CHECKOUT DETAILS
        // ============================================

        return {
            paymentId:
                createdPayment.paymentId,

            planId:
                plan.planId,

            razorpayOrderId:
                order.id,

            amount:
                plan.price,

            currency,

            keyId:
                this._razorpayKeyId,
        };
    }
}