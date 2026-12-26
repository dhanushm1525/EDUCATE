import type { ClientSession } from "mongoose";

import {
    IWalletCouponRedemptionTransaction,
    WalletCouponRedemptionInput,
    WalletCouponRedemptionResult,
} from "../../application/interfaces/services/IWalletCouponRedemptionTransaction";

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

export class MongoWalletCouponRedemptionTransaction
    implements IWalletCouponRedemptionTransaction<ClientSession> {
    // ============================================
    // EXECUTE WALLET COUPON REDEMPTION
    // ============================================

    async execute(
        input: WalletCouponRedemptionInput,

        context: ClientSession,
    ): Promise<WalletCouponRedemptionResult> {
        // ============================================
        // REQUIRE ACTIVE DATABASE TRANSACTION
        // ============================================

        if (!context.inTransaction()) {
            throw new Error(
                "Wallet coupon redemption requires an active database transaction",
            );
        }

        // ============================================
        // VALIDATE INPUT
        // ============================================

        this.validateInput(input);

        const userId =
            input.userId.toLowerCase();

        const courseId =
            input.courseId.toLowerCase();

        const paymentId =
            input.paymentId.toLowerCase();

        // ============================================
        // PREVENT DUPLICATE COUPON REDEMPTION
        // ============================================

        const existingRedemption =
            await CouponRedemptionModel.exists({
                paymentId,
            })
                .session(context)
                .exec();

        if (existingRedemption) {
            throw new AppError(
                "A coupon has already been redeemed for this payment",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // PURCHASE WITHOUT COUPON
        // ============================================

        if (input.couponCode === undefined) {
            this.validateExpectedAmount(
                input.originalAmount,

                input.expectedAmount,
            );

            return {
                originalAmount:
                    input.originalAmount,

                discountAmount: 0,

                finalAmount:
                    input.originalAmount,

                redemption: null,
            };
        }

        // ============================================
        // NORMALIZE AND VALIDATE COUPON CODE
        // ============================================

        const couponCode =
            CouponPolicy.normalizeCode(
                input.couponCode,
            );

        CouponPolicy.validateCode(
            couponCode,
        );

        // ============================================
        // FIND COUPON
        // ============================================

        const couponDocument =
            await CouponModel.findOne({
                code: couponCode,
            })
                .session(context)
                .exec();

        if (!couponDocument) {
            throw new AppError(
                "Invalid coupon code",
                HttpStatusCode.NOT_FOUND,
            );
        }

        const coupon =
            CouponPersistenceMapper.toDomain(
                couponDocument,
            );

        CouponPolicy.validateConfiguration(
            coupon,
        );

        // ============================================
        // CHECK USER COUPON USAGE
        // ============================================

        const userUsageCount =
            await CouponRedemptionModel.countDocuments({
                couponId:
                    couponDocument._id,

                userId,

                status: {
                    $in: [
                        CouponRedemptionStatus.RESERVED,

                        CouponRedemptionStatus.REDEEMED,
                    ],
                },
            })
                .session(context)
                .exec();

        // ============================================
        // VALIDATE COUPON ELIGIBILITY
        // ============================================

        const now =
            new Date();

        CouponPolicy.validateEligibility(
            coupon,

            courseId,

            input.originalAmount,

            userUsageCount,

            now,
        );

        // ============================================
        // CALCULATE ACTUAL COUPON DISCOUNT
        // ============================================

        const pricing =
            CouponDiscountPolicy.calculate(
                coupon,

                input.originalAmount,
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

        // ============================================
        // VALIDATE EXPECTED PURCHASE AMOUNT
        // ============================================

        this.validateExpectedAmount(
            pricing.finalAmount,

            input.expectedAmount,
        );

        // ============================================
        // CALCULATE UPDATED COUPON COUNTERS
        // ============================================

        const updatedUsedCount =
            coupon.usedCount + 1;

        const updatedVersion =
            coupon.version + 1;

        const totalAllocated =
            updatedUsedCount +
            coupon.reservedCount;

        if (
            !Number.isSafeInteger(updatedUsedCount) ||
            !Number.isSafeInteger(updatedVersion) ||
            !Number.isSafeInteger(totalAllocated)
        ) {
            throw new Error(
                "Coupon usage counters exceed supported limits",
            );
        }

        CouponPolicy.validateConfiguration({
            ...coupon,

            usedCount:
                updatedUsedCount,

            version:
                updatedVersion,
        });

        // ============================================
        // ATOMICALLY REDEEM COUPON
        // ============================================

        const updatedCoupon =
            await CouponModel.findOneAndUpdate(
                {
                    _id:
                        couponDocument._id,

                    version:
                        coupon.version,

                    usedCount:
                        coupon.usedCount,

                    reservedCount:
                        coupon.reservedCount,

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
                        usedCount: 1,

                        version: 1,
                    },
                },
                {
                    returnDocument: "after",

                    runValidators: true,

                    session: context,
                },
            ).exec();

        if (!updatedCoupon) {
            throw new AppError(
                "Coupon availability has changed. Please apply the coupon again.",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // CREATE REDEEMED COUPON RECORD
        // ============================================

        const redemption: CouponRedemption = {
            couponId:
                couponDocument._id.toString(),

            userId,

            courseId,

            paymentId,

            couponCode:
                coupon.code,

            originalAmount:
                pricing.originalAmount,

            discountAmount:
                pricing.discountAmount,

            finalAmount:
                pricing.finalAmount,

            status:
                CouponRedemptionStatus.REDEEMED,

            expiresAt:
                coupon.expiresAt,

            redeemedAt:
                now,

            createdAt:
                now,

            updatedAt:
                now,
        };

        const [redemptionDocument] =
            await CouponRedemptionModel.create(
                [
                    CouponRedemptionPersistenceMapper.toPersistence(
                        redemption,
                    ),
                ],
                {
                    session: context,
                },
            );

        // ============================================
        // RETURN WALLET CHECKOUT PRICING
        // ============================================

        return {
            originalAmount:
                pricing.originalAmount,

            discountAmount:
                pricing.discountAmount,

            finalAmount:
                pricing.finalAmount,

            redemption:
                CouponRedemptionPersistenceMapper.toDomain(
                    redemptionDocument,
                ),
        };
    }

    // ============================================
    // VALIDATE EXPECTED PURCHASE AMOUNT
    // ============================================

    private validateExpectedAmount(
        actualAmount: number,

        expectedAmount: number,
    ): void {
        if (actualAmount !== expectedAmount) {
            throw new AppError(
                "The checkout price has changed. Please review the updated amount before purchasing.",
                HttpStatusCode.CONFLICT,
            );
        }
    }

    // ============================================
    // VALIDATE TRANSACTION INPUT
    // ============================================

    private validateInput(
        input: WalletCouponRedemptionInput,
    ): void {
        const objectIdPattern =
            /^[a-f\d]{24}$/i;

        const identifiers = [
            input.userId,

            input.courseId,

            input.paymentId,
        ];

        if (
            identifiers.some(
                (value) =>
                    typeof value !== "string" ||
                    !objectIdPattern.test(value),
            )
        ) {
            throw new AppError(
                "Invalid wallet coupon redemption identity",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        PaymentAmountPolicy.validatePayableAmount(
            input.originalAmount,
        );

        PaymentAmountPolicy.validatePayableAmount(
            input.expectedAmount,
        );

        if (
            input.couponCode !== undefined &&
            typeof input.couponCode !== "string"
        ) {
            throw new AppError(
                "Invalid coupon code",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }
}