import mongoose from "mongoose";

import {
    ICouponPaymentTransaction,
    CreateCouponPaymentInput,
} from "../../application/interfaces/services/ICouponPaymentTransaction";

import {
    Payment,
    PaymentStatus,
} from "../../domain/entities/Payment";

import { PaymentAmountPolicy } from "../../domain/policies/PaymentAmountPolicy";

import { CouponRedemptionStatus } from "../../shared/enums/CouponRedemptionStatus";

import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";

import { PaymentModel } from "../database/models/PaymentModel";

import { CouponRedemptionModel } from "../database/models/CouponRedemptionModel";

import { PaymentPersistenceMapper } from "../mappers/PaymentPersistenceMapper";

import { AppError } from "../../shared/errors/AppError";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoCouponPaymentTransaction
    implements ICouponPaymentTransaction {

    async execute(
        input: CreateCouponPaymentInput,
    ): Promise<Payment> {

        PaymentAmountPolicy.validatePayableAmount(
            input.amount,
        );

        if (input.currency !== "INR") {
            throw new AppError(
                "Invalid payment currency",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const session =
            await mongoose.startSession();

        let result: Payment | null = null;

        try {

            await session.withTransaction(async () => {

                // ============================================
                // FIND COUPON RESERVATION
                // ============================================

                const redemption =
                    await CouponRedemptionModel.findById(
                        input.redemptionId,
                    ).session(session);

                if (!redemption) {
                    throw new AppError(
                        "Coupon reservation not found",
                        HttpStatusCode.NOT_FOUND,
                    );
                }

                // ============================================
                // VALIDATE OWNERSHIP
                // ============================================

                if (
                    redemption.userId.toString() !==
                    input.userId.toLowerCase() ||

                    redemption.courseId.toString() !==
                    input.courseId.toLowerCase()
                ) {
                    throw new AppError(
                        "Coupon reservation ownership mismatch",
                        HttpStatusCode.FORBIDDEN,
                    );
                }

                // ============================================
                // VALIDATE PRICING
                // ============================================

                PaymentAmountPolicy.validatePricing(
                    redemption.originalAmount,
                    redemption.discountAmount,
                    redemption.finalAmount,
                );

                if (
                    redemption.finalAmount !== input.amount ||
                    redemption.discountAmount <= 0
                ) {
                    throw new AppError(
                        "Payment amount does not match coupon pricing",
                        HttpStatusCode.BAD_REQUEST,
                    );
                }

                // ============================================
                // HANDLE EXISTING PAYMENT LINK
                // ============================================

                if (redemption.paymentId) {

                    const existingPayment =
                        await PaymentModel.findById(
                            redemption.paymentId,
                        ).session(session);

                    if (
                        !existingPayment ||

                        (
                            existingPayment.sourceType !== undefined &&
                            existingPayment.sourceType !==
                            RevenueSourceType.COURSE
                        ) ||

                        existingPayment.razorpayOrderId !==
                        input.razorpayOrderId ||

                        existingPayment.userId.toString() !==
                        redemption.userId.toString() ||

                        existingPayment.courseId?.toString() !==
                        redemption.courseId.toString() ||

                        existingPayment.couponId?.toString() !==
                        redemption.couponId.toString() ||

                        existingPayment.couponRedemptionId?.toString() !==
                        redemption._id.toString() ||

                        existingPayment.couponCode !==
                        redemption.couponCode ||

                        existingPayment.originalAmount !==
                        redemption.originalAmount ||

                        existingPayment.discountAmount !==
                        redemption.discountAmount ||

                        existingPayment.amount !== input.amount ||

                        existingPayment.currency !== input.currency
                    ) {

                        throw new AppError(
                            "Coupon reservation is already linked to another payment",
                            HttpStatusCode.CONFLICT,
                        );
                    }

                    result =
                        PaymentPersistenceMapper.toDomain(
                            existingPayment,
                        );

                    return;
                }

                // ============================================
                // VALIDATE RESERVATION STATUS
                // ============================================

                if (
                    redemption.status !==
                    CouponRedemptionStatus.RESERVED
                ) {
                    throw new AppError(
                        "Coupon reservation is no longer available",
                        HttpStatusCode.CONFLICT,
                    );
                }

                // ============================================
                // PREPARE COURSE PAYMENT ENTITY
                // ============================================

                const now = new Date();

                const payment: Payment = {

                    userId:
                        redemption.userId.toString(),

                    sourceType:
                        RevenueSourceType.COURSE,

                    sourceId:
                        redemption.courseId.toString(),

                    courseId:
                        redemption.courseId.toString(),

                    razorpayOrderId:
                        input.razorpayOrderId,

                    originalAmount:
                        redemption.originalAmount,

                    discountAmount:
                        redemption.discountAmount,

                    amount:
                        redemption.finalAmount,

                    currency:
                        input.currency,

                    couponId:
                        redemption.couponId.toString(),

                    couponCode:
                        redemption.couponCode,

                    couponRedemptionId:
                        redemption._id.toString(),

                    status:
                        PaymentStatus.CREATED,

                    createdAt: now,

                    updatedAt: now,
                };

                // ============================================
                // CREATE PAYMENT RECORD
                // ============================================

                const [createdPayment] =
                    await PaymentModel.create(
                        [
                            PaymentPersistenceMapper
                                .toPersistence(payment),
                        ],
                        {
                            session,
                        },
                    );

                // ============================================
                // LINK RESERVATION TO PAYMENT
                // ============================================

                const linkedRedemption =
                    await CouponRedemptionModel.findOneAndUpdate(
                        {
                            _id: redemption._id,

                            status:
                                CouponRedemptionStatus.RESERVED,

                            paymentId: {
                                $exists: false,
                            },
                        },
                        {
                            $set: {

                                paymentId:
                                    createdPayment._id,
                            },
                        },
                        {
                            new: true,

                            runValidators: true,

                            session,
                        },
                    );

                if (!linkedRedemption) {

                    throw new AppError(
                        "Failed to link coupon reservation to payment",
                        HttpStatusCode.CONFLICT,
                    );
                }

                // ============================================
                // PREPARE RESULT
                // ============================================

                result =
                    PaymentPersistenceMapper.toDomain(
                        createdPayment,
                    );
            });

            if (!result) {

                throw new Error(
                    "Coupon payment transaction did not complete",
                );
            }

            return result;

        } finally {

            await session.endSession();
        }
    }
}