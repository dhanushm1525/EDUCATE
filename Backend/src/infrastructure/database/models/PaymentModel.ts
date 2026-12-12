import {
    Document,
    Schema,
    model,
    Types,
} from "mongoose";

import { PaymentStatus } from "../../../domain/entities/Payment";

import { RevenueSourceType } from "../../../shared/enums/RevenueSourceType";

export interface PaymentDocument extends Document {
    userId: Types.ObjectId;

    sourceType?: RevenueSourceType;
    sourceId?: Types.ObjectId;

    courseId?: Types.ObjectId;

    liveSessionId?: Types.ObjectId;
    bookingId?: Types.ObjectId;
    reservationAttemptId?: string;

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
            immutable: true,
        },

        sourceType: {
            type: String,
            enum: Object.values(RevenueSourceType),
            required: true,
            immutable: true,
        },

        sourceId: {
            type: Schema.Types.ObjectId,
            required: true,
            immutable: true,
        },

        courseId: {
            type: Schema.Types.ObjectId,
            ref: "Course",
            immutable: true,
        },

        liveSessionId: {
            type: Schema.Types.ObjectId,
            ref: "LiveSession",
            immutable: true,
        },

        bookingId: {
            type: Schema.Types.ObjectId,
            ref: "LiveSessionBooking",
            immutable: true,
        },

        reservationAttemptId: {
            type: String,
            trim: true,
            immutable: true,
            match: /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
        },

        razorpayOrderId: {
            type: String,
            required: true,
            unique: true,
            immutable: true,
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

// ============================================
// VALIDATE PAYMENT SOURCE
// ============================================

paymentSchema.pre("validate", function () {

    if (
        this.sourceType ===
        RevenueSourceType.COURSE
    ) {
        if (!this.courseId) {
            this.invalidate(
                "courseId",
                "Course payments require a course ID",
            );
        }

        if (
            this.sourceId?.toString() !==
            this.courseId?.toString()
        ) {
            this.invalidate(
                "sourceId",
                "Payment source must match course ID",
            );
        }

        if (
            this.liveSessionId !== undefined ||
            this.bookingId !== undefined ||
            this.reservationAttemptId !== undefined
        ) {
            this.invalidate(
                "sourceType",
                "Course payments cannot contain live session references",
            );
        }
    }

    if (
        this.sourceType ===
        RevenueSourceType.LIVE_CLASS
    ) {
        if (!this.liveSessionId) {
            this.invalidate(
                "liveSessionId",
                "Live session payments require a session ID",
            );
        }

        if (!this.bookingId) {
            this.invalidate(
                "bookingId",
                "Live session payments require a booking ID",
            );
        }

        if (!this.reservationAttemptId) {
            this.invalidate(
                "reservationAttemptId",
                "Live session payments require a reservation attempt ID",
            );
        }

        if (
            this.sourceId?.toString() !==
            this.liveSessionId?.toString()
        ) {
            this.invalidate(
                "sourceId",
                "Payment source must match live session ID",
            );
        }

        if (this.courseId !== undefined) {
            this.invalidate(
                "courseId",
                "Live session payments cannot contain a course ID",
            );
        }

        if (
            this.couponId !== undefined ||
            this.couponCode !== undefined ||
            this.couponRedemptionId !== undefined ||
            (this.discountAmount ?? 0) !== 0
        ) {
            this.invalidate(
                "couponId",
                "Coupons are not supported for live session payments",
            );
        }

        if (
            this.originalAmount !== undefined &&
            this.originalAmount !== this.amount
        ) {
            this.invalidate(
                "originalAmount",
                "Live session payments cannot contain discounted pricing",
            );
        }
    }
});

// ============================================
// INDEXES
// ============================================

// User payment history.
paymentSchema.index({
    userId: 1,
    createdAt: -1,
});

// Existing course-level queries.
paymentSchema.index({
    courseId: 1,
    status: 1,
});

// Generalized payment source queries.
paymentSchema.index({
    sourceType: 1,
    sourceId: 1,
    status: 1,
});

// Coupon-related queries.
paymentSchema.index({
    couponId: 1,
    status: 1,
});

// Prevent multiple payments for one coupon redemption.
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

// One persisted payment per live session reservation attempt.
paymentSchema.index(
    {
        reservationAttemptId: 1,
    },
    {
        unique: true,
        partialFilterExpression: {
            reservationAttemptId: {
                $type: "string",
            },
        },
    },
);

// Booking payment history.
paymentSchema.index({
    bookingId: 1,
    createdAt: -1,
});

export const PaymentModel =
    model<PaymentDocument>(
        "Payment",
        paymentSchema,
    );