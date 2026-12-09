import mongoose, { Types } from "mongoose";

import {
    ICouponReservationTransaction,
    ReserveCouponInput,
} from "../../application/interfaces/services/ICouponReservationTransaction";

import { CouponRedemption } from "../../domain/entities/CouponRedemption";

import { CouponPolicy } from "../../domain/policies/CouponPolicy";
import { CouponDiscountPolicy } from "../../domain/policies/CouponDiscountPolicy";
import { PaymentAmountPolicy } from "../../domain/policies/PaymentAmountPolicy";

import { CouponRedemptionStatus } from "../../shared/enums/CouponRedemptionStatus";

import { CouponModel } from "../database/models/CouponModel";
import { CouponRedemptionModel } from "../database/models/CouponRedemptionModel";

import { CouponPersistenceMapper } from "../mappers/CouponPersistenceMapper";
import { CouponRedemptionPersistenceMapper } from "../mappers/CouponRedemptionPersistenceMapper";

import { AppError } from "../../shared/errors/AppError";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoCouponReservationTransaction
    implements ICouponReservationTransaction {
    private static readonly RESERVATION_DURATION_MS =
        15 * 60 * 1000;

    async execute(
        input: ReserveCouponInput,
    ): Promise<CouponRedemption> {

        PaymentAmountPolicy.validatePricing(
            input.originalAmount,
            input.discountAmount,
            input.finalAmount,
        );

        const session = await mongoose.startSession();

        let result: CouponRedemption | null = null;

        try {
            await session.withTransaction(async () => {

                // ============================================
                // FIND COUPON
                // ============================================

                const couponDocument =
                    await CouponModel.findById(
                        input.couponId,
                    ).session(session);

                if (!couponDocument) {
                    throw new AppError(
                        "Coupon not found",
                        HttpStatusCode.NOT_FOUND,
                    );
                }

                const coupon =
                    CouponPersistenceMapper.toDomain(
                        couponDocument,
                    );

                // ============================================
                // VALIDATE COUPON VERSION
                // ============================================

                if (
                    coupon.version !== input.expectedVersion
                ) {
                    throw new AppError(
                        "Coupon availability has changed. Please apply the coupon again.",
                        HttpStatusCode.CONFLICT,
                    );
                }

                // ============================================
                // CHECK PER-USER USAGE
                // ============================================

                const userUsageCount =
                    await CouponRedemptionModel.countDocuments({
                        couponId: new Types.ObjectId(
                            input.couponId,
                        ),

                        userId: new Types.ObjectId(
                            input.userId,
                        ),

                        status: {
                            $in: [
                                CouponRedemptionStatus.RESERVED,
                                CouponRedemptionStatus.REDEEMED,
                            ],
                        },
                    }).session(session);

                // ============================================
                // REVALIDATE COUPON ELIGIBILITY
                // ============================================

                const now = new Date();

                CouponPolicy.validateEligibility(
                    coupon,
                    input.courseId,
                    input.originalAmount,
                    userUsageCount,
                    now,
                );

                // ============================================
                // REVALIDATE DISCOUNT
                // ============================================

                const pricing =
                    CouponDiscountPolicy.calculate(
                        coupon,
                        input.originalAmount,
                    );

                if (
                    pricing.discountAmount <= 0 ||
                    pricing.discountAmount !==
                    input.discountAmount ||
                    pricing.finalAmount !==
                    input.finalAmount
                ) {
                    throw new AppError(
                        "Coupon pricing has changed. Please apply the coupon again.",
                        HttpStatusCode.CONFLICT,
                    );
                }

                PaymentAmountPolicy.validatePricing(
                    pricing.originalAmount,
                    pricing.discountAmount,
                    pricing.finalAmount,
                );

                // ============================================
                // ATOMICALLY RESERVE COUPON
                // ============================================

                const updatedCoupon =
                    await CouponModel.findOneAndUpdate(
                        {
                            _id: couponDocument._id,

                            version: input.expectedVersion,

                            isActive: true,

                            startsAt: {
                                $lte: now,
                            },

                            expiresAt: {
                                $gt: now,
                            },
                        },
                        {
                            $inc: {
                                reservedCount: 1,
                                version: 1,
                            },
                        },
                        {
                            new: true,
                            runValidators: true,
                            session,
                        },
                    );

                if (!updatedCoupon) {
                    throw new AppError(
                        "Coupon could not be reserved. Please try again.",
                        HttpStatusCode.CONFLICT,
                    );
                }

                // ============================================
                // CREATE RESERVATION RECORD
                // ============================================

                const redemption: CouponRedemption = {
                    couponId: input.couponId,
                    userId: input.userId,
                    courseId: input.courseId,

                    couponCode: coupon.code,

                    originalAmount: pricing.originalAmount,
                    discountAmount: pricing.discountAmount,
                    finalAmount: pricing.finalAmount,

                    status: CouponRedemptionStatus.RESERVED,

                    expiresAt: new Date(
                        now.getTime() +
                        MongoCouponReservationTransaction
                            .RESERVATION_DURATION_MS,
                    ),

                    createdAt: now,
                    updatedAt: now,
                };

                const [createdRedemption] =
                    await CouponRedemptionModel.create(
                        [
                            CouponRedemptionPersistenceMapper
                                .toPersistence(redemption),
                        ],
                        {
                            session,
                        },
                    );

                result =
                    CouponRedemptionPersistenceMapper.toDomain(
                        createdRedemption,
                    );
            });

            if (!result) {
                throw new Error(
                    "Coupon reservation transaction did not complete",
                );
            }

            return result;

        } finally {
            await session.endSession();
        }
    }
}