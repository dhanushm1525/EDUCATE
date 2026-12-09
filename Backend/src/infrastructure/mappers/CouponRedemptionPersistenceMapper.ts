import { Types } from "mongoose";

import {
    CouponRedemption,
} from "../../domain/entities/CouponRedemption";

import {
    CouponRedemptionDocument,
} from "../database/models/CouponRedemptionModel";

export class CouponRedemptionPersistenceMapper {
    static toDomain(
        document: CouponRedemptionDocument,
    ): CouponRedemption {
        return {
            redemptionId: document._id.toString(),

            couponId: document.couponId.toString(),
            userId: document.userId.toString(),
            courseId: document.courseId.toString(),

            paymentId: document.paymentId?.toString(),

            couponCode: document.couponCode,

            originalAmount: document.originalAmount,
            discountAmount: document.discountAmount,
            finalAmount: document.finalAmount,

            status: document.status,

            expiresAt: document.expiresAt,

            redeemedAt: document.redeemedAt,
            releasedAt: document.releasedAt,

            createdAt: document.createdAt,
            updatedAt: document.updatedAt,
        };
    }

    static toPersistence(redemption: CouponRedemption) {
        return {
            couponId: new Types.ObjectId(redemption.couponId),

            userId: new Types.ObjectId(redemption.userId),

            courseId: new Types.ObjectId(redemption.courseId),

            ...(redemption.paymentId
                ? {
                    paymentId: new Types.ObjectId(
                        redemption.paymentId,
                    ),
                }
                : {}),

            couponCode: redemption.couponCode,

            originalAmount: redemption.originalAmount,
            discountAmount: redemption.discountAmount,
            finalAmount: redemption.finalAmount,

            status: redemption.status,

            expiresAt: redemption.expiresAt,

            redeemedAt: redemption.redeemedAt,
            releasedAt: redemption.releasedAt,
        };
    }
}