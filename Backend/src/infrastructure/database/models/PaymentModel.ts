import {
    Document,
    Schema,
    model,
    Types,
} from "mongoose";

import { PaymentStatus } from "../../../domain/entities/Payment";

export interface PaymentDocument extends Document {
    userId: Types.ObjectId;
    courseId: Types.ObjectId;

    razorpayOrderId: string;
    razorpayPaymentId?: string;

    originalAmount?: number;
    discountAmount?: number;
    amount: number;
    currency: string;

    couponId?: Types.ObjectId;
    couponCode?: string;
    couponRedemptionId?: Types.ObjectId;

    status: PaymentStatus;

    failureReason?: string;
    paidAt?: Date;

    createdAt: Date;
    updatedAt: Date;
}

const paymentSchema = new Schema<PaymentDocument>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        courseId: {
            type: Schema.Types.ObjectId,
            ref: "Course",
            required: true,
        },

        razorpayOrderId: {
            type: String,
            required: true,
            unique: true,
        },

        razorpayPaymentId: {
            type: String,
            unique: true,
            sparse: true,
        },

        originalAmount: {
            type: Number,
            min: 1,
            immutable: true,
            validate: {
                validator: Number.isSafeInteger,
                message: "Original amount must be an integer",
            },
        },

        discountAmount: {
            type: Number,
            min: 0,
            immutable: true,
            validate: {
                validator: Number.isSafeInteger,
                message: "Discount amount must be an integer",
            },
        },

        amount: {
            type: Number,
            required: true,
            min: 1,
            immutable: true,
            validate: {
                validator: Number.isSafeInteger,
                message: "Payment amount must be an integer",
            },
        },

        currency: {
            type: String,
            required: true,
            default: "INR",
            immutable: true,
        },

        couponId: {
            type: Schema.Types.ObjectId,
            ref: "Coupon",
            immutable: true,
        },

        couponCode: {
            type: String,
            trim: true,
            uppercase: true,
            immutable: true,
        },

        couponRedemptionId: {
            type: Schema.Types.ObjectId,
            ref: "CouponRedemption",
            immutable: true,
        },

        status: {
            type: String,
            enum: Object.values(PaymentStatus),
            required: true,
            default: PaymentStatus.CREATED,
        },

        failureReason: {
            type: String,
        },

        paidAt: {
            type: Date,
        },
    },
    {
        timestamps: true,
    },
);

// User payment history
paymentSchema.index({
    userId: 1,
    createdAt: -1,
});

// Course-level payment queries
paymentSchema.index({
    courseId: 1,
    status: 1,
});

// Coupon-related payment queries
paymentSchema.index({
    couponId: 1,
    status: 1,
});

// Prevent linking multiple payments to one redemption
paymentSchema.index(
    {
        couponRedemptionId: 1,
    },
    {
        unique: true,
        partialFilterExpression: {
            couponRedemptionId: {
                $type: "objectId",
            },
        },
    },
);

export const PaymentModel = model<PaymentDocument>(
    "Payment",
    paymentSchema,
);