import { Schema, model, Document, Types } from "mongoose";

import { CouponRedemptionStatus } from "../../../shared/enums/CouponRedemptionStatus";

export interface CouponRedemptionDocument extends Document {
    _id: Types.ObjectId;

    couponId: Types.ObjectId;
    userId: Types.ObjectId;
    courseId: Types.ObjectId;

    paymentId?: Types.ObjectId;

    couponCode: string;

    originalAmount: number;
    discountAmount: number;
    finalAmount: number;

    status: CouponRedemptionStatus;

    expiresAt: Date;

    redeemedAt?: Date;
    releasedAt?: Date;

    createdAt: Date;
    updatedAt: Date;
}

const couponRedemptionSchema =
    new Schema<CouponRedemptionDocument>(
        {
            couponId: {
                type: Schema.Types.ObjectId,
                ref: "Coupon",
                required: true,
                immutable: true,
            },

            userId: {
                type: Schema.Types.ObjectId,
                ref: "User",
                required: true,
                immutable: true,
            },

            courseId: {
                type: Schema.Types.ObjectId,
                ref: "Course",
                required: true,
                immutable: true,
            },

            paymentId: {
                type: Schema.Types.ObjectId,
                ref: "Payment",
            },

            couponCode: {
                type: String,
                required: true,
                trim: true,
                uppercase: true,
                immutable: true,
            },

            originalAmount: {
                type: Number,
                required: true,
                min: 1,
                immutable: true,
                validate: Number.isSafeInteger,
            },

            discountAmount: {
                type: Number,
                required: true,
                min: 0,
                immutable: true,
                validate: Number.isSafeInteger,
            },

            finalAmount: {
                type: Number,
                required: true,
                min: 0,
                immutable: true,
                validate: Number.isSafeInteger,
            },

            status: {
                type: String,
                enum: Object.values(CouponRedemptionStatus),
                required: true,
                default: CouponRedemptionStatus.RESERVED,
            },

            expiresAt: {
                type: Date,
                required: true,
            },

            redeemedAt: {
                type: Date,
            },

            releasedAt: {
                type: Date,
            },
        },
        {
            timestamps: true,
        },
    );

// A payment can have only one coupon redemption.
couponRedemptionSchema.index(
    { paymentId: 1 },
    {
        unique: true,
        partialFilterExpression: {
            paymentId: { $type: "objectId" },
        },
    },
);

// Per-user coupon usage validation.
couponRedemptionSchema.index({
    couponId: 1,
    userId: 1,
    status: 1,
});

// Admin redemption history.
couponRedemptionSchema.index({
    couponId: 1,
    createdAt: -1,
    _id: -1,
});

// Reservation reconciliation.
couponRedemptionSchema.index({
    status: 1,
    expiresAt: 1,
    _id: 1,
});

export const CouponRedemptionModel =
    model<CouponRedemptionDocument>(
        "CouponRedemption",
        couponRedemptionSchema,
    );