import mongoose from "mongoose";

import {
    ICouponReleaseTransaction,
    ReleaseCouponInput,
    ReleaseCouponResult,
} from "../../application/interfaces/services/ICouponReleaseTransaction";

import { CouponRedemptionStatus } from "../../shared/enums/CouponRedemptionStatus";

import { CouponModel } from "../database/models/CouponModel";
import { CouponRedemptionModel } from "../database/models/CouponRedemptionModel";

import { AppError } from "../../shared/errors/AppError";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoCouponReleaseTransaction
    implements ICouponReleaseTransaction
{
    async execute(
        input: ReleaseCouponInput,
    ): Promise<ReleaseCouponResult> {

        const session = await mongoose.startSession();

        let result: ReleaseCouponResult | null = null;

        try {
            await session.withTransaction(async () => {

                // ============================================
                // FIND RESERVATION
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
                // IDEMPOTENCY CHECK
                // ============================================

                if (
                    redemption.status ===
                    CouponRedemptionStatus.RELEASED
                ) {
                    result = {
                        redemptionId:
                            redemption._id.toString(),

                        alreadyReleased: true,
                    };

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
                        "Only reserved coupons can be released",
                        HttpStatusCode.CONFLICT,
                    );
                }

                // ============================================
                // PREVENT LINKED PAYMENT RELEASE
                // ============================================

                if (redemption.paymentId) {
                    throw new AppError(
                        "Payment-linked reservations require reconciliation",
                        HttpStatusCode.CONFLICT,
                    );
                }

                // ============================================
                // MARK RESERVATION AS RELEASED
                // ============================================

                const releasedRedemption =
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
                                status:
                                    CouponRedemptionStatus.RELEASED,

                                releasedAt: new Date(),
                            },
                        },
                        {
                            new: true,
                            runValidators: true,
                            session,
                        },
                    );

                if (!releasedRedemption) {
                    throw new AppError(
                        "Coupon reservation has changed",
                        HttpStatusCode.CONFLICT,
                    );
                }

                // ============================================
                // RESTORE COUPON AVAILABILITY
                // ============================================

                const updatedCoupon =
                    await CouponModel.findOneAndUpdate(
                        {
                            _id: redemption.couponId,

                            reservedCount: {
                                $gt: 0,
                            },
                        },
                        {
                            $inc: {
                                reservedCount: -1,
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
                    throw new Error(
                        "Failed to restore coupon availability",
                    );
                }

                // ============================================
                // PREPARE RESULT
                // ============================================

                result = {
                    redemptionId:
                        releasedRedemption._id.toString(),

                    alreadyReleased: false,
                };
            });

            if (!result) {
                throw new Error(
                    "Coupon release transaction did not complete",
                );
            }

            return result;

        } finally {
            await session.endSession();
        }
    }
}