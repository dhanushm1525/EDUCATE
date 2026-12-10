import { Schema, model, Document, Types } from "mongoose";

import { CouponDiscountType } from "../../../shared/enums/CouponDiscountType";
import { CouponVisibility } from "../../../shared/enums/CouponVisibility";

export interface CouponDocument extends Document {
    _id: Types.ObjectId;

    code: string;
    description?: string;

    visibility: CouponVisibility;

    discountType: CouponDiscountType;
    discountValue: number;

    minPurchaseAmount: number;
    maxDiscountAmount?: number;

    usageLimit?: number;
    perUserLimit: number;

    usedCount: number;
    reservedCount: number;

    version: number;

    applicableCourseIds: Types.ObjectId[];

    startsAt: Date;
    expiresAt: Date;

    isActive: boolean;

    createdBy: Types.ObjectId;

    createdAt: Date;
    updatedAt: Date;
}

const couponSchema = new Schema<CouponDocument>(
    {
        code: {
            type: String,
            required: true,
            trim: true,
            uppercase: true,
            minlength: 3,
            maxlength: 30,
            match: /^[A-Z0-9_-]+$/,
        },

        description: {
            type: String,
            trim: true,
            maxlength: 500,
        },

        visibility: {
            type: String,
            enum: Object.values(CouponVisibility),
            required: true,
            default: CouponVisibility.PRIVATE,
        },

        discountType: {
            type: String,
            enum: Object.values(CouponDiscountType),
            required: true,
        },

        discountValue: {
            type: Number,
            required: true,
            min: 1,
            validate: {
                validator: Number.isSafeInteger,
                message: "Discount value must be an integer",
            },
        },

        minPurchaseAmount: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
            validate: Number.isSafeInteger,
        },

        maxDiscountAmount: {
            type: Number,
            min: 1,
            validate: Number.isSafeInteger,
        },

        usageLimit: {
            type: Number,
            min: 1,
            validate: Number.isSafeInteger,
        },

        perUserLimit: {
            type: Number,
            required: true,
            default: 1,
            min: 1,
            validate: Number.isSafeInteger,
        },

        usedCount: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
            validate: Number.isSafeInteger,
        },

        reservedCount: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
            validate: Number.isSafeInteger,
        },

        version: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
            validate: Number.isSafeInteger,
        },

        applicableCourseIds: {
            type: [
                {
                    type: Schema.Types.ObjectId,
                    ref: "Course",
                },
            ],
            default: [],
        },

        startsAt: {
            type: Date,
            required: true,
        },

        expiresAt: {
            type: Date,
            required: true,
        },

        isActive: {
            type: Boolean,
            required: true,
            default: true,
        },

        createdBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true,
        },
    },
    {
        timestamps: true,
    },
);

couponSchema.path("code").immutable(true);

// Prevent duplicate coupon codes.
couponSchema.index(
    { code: 1 },
    { unique: true },
);

// Admin listing and pagination.
couponSchema.index({
    createdAt: -1,
    _id: -1,
});

// Admin filtering by active status.
couponSchema.index({
    isActive: 1,
    createdAt: -1,
    _id: -1,
});

// Admin filtering by discount type.
couponSchema.index({
    discountType: 1,
    createdAt: -1,
    _id: -1,
});

// Discoverable coupon lookup.
couponSchema.index({
    visibility: 1,
    isActive: 1,
    expiresAt: 1,
    startsAt: 1,
});

export const CouponModel = model<CouponDocument>(
    "Coupon",
    couponSchema,
);