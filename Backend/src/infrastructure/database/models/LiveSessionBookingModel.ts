import {
    Document,
    Schema,
    model,
    Types,
} from "mongoose";

import { LiveSessionBookingStatus } from "../../../shared/enums/LiveSessionBookingStatus";

import { LiveSessionPolicy } from "../../../domain/policies/LiveSessionPolicy";

export interface LiveSessionBookingDocument
    extends Document {

    liveSessionId: Types.ObjectId;

    userId: Types.ObjectId;

    reservationAttemptId: string;

    checkoutIntentId?: Types.ObjectId;

    paymentId?: Types.ObjectId;

    amount: number;

    currency: "INR";

    status: LiveSessionBookingStatus;

    reservationExpiresAt?: Date;

    bookedAt?: Date;

    cancelledAt?: Date;

    cancellationReason?: string;

    cancelledBy?: Types.ObjectId;

    refundedAt?: Date;

    createdAt: Date;

    updatedAt: Date;
}

const liveSessionBookingSchema =
    new Schema<LiveSessionBookingDocument>(
        {
            liveSessionId: {
                type: Schema.Types.ObjectId,
                ref: "LiveSession",
                required: true,
                immutable: true,
            },

            userId: {
                type: Schema.Types.ObjectId,
                ref: "User",
                required: true,
                immutable: true,
            },

            reservationAttemptId: {
                type: String,
                required: true,
                trim: true,
                match: /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
            },

            checkoutIntentId: {
                type: Schema.Types.ObjectId,
                ref: "LiveSessionCheckoutIntent",
            },

            paymentId: {
                type: Schema.Types.ObjectId,
                ref: "Payment",
            },

            amount: {
                type: Number,
                required: true,
                min: LiveSessionPolicy.MIN_PRICE,
                validate: Number.isSafeInteger,
            },

            currency: {
                type: String,
                enum: ["INR"],
                required: true,
                default: "INR",
                immutable: true,
            },

            status: {
                type: String,
                enum: Object.values(
                    LiveSessionBookingStatus,
                ),
                required: true,
                default:
                    LiveSessionBookingStatus.RESERVED,
            },

            reservationExpiresAt: {
                type: Date,
            },

            bookedAt: {
                type: Date,
            },

            cancelledAt: {
                type: Date,
            },

            cancellationReason: {
                type: String,
                trim: true,
                maxlength: 500,
            },

            cancelledBy: {
                type: Schema.Types.ObjectId,
                ref: "User",
            },

            refundedAt: {
                type: Date,
            },
        },
        {
            timestamps: true,
        },
    );

liveSessionBookingSchema.pre(
    "validate",
    function () {

        if (
            this.status ===
            LiveSessionBookingStatus.RESERVED &&
            !this.reservationExpiresAt
        ) {
            this.invalidate(
                "reservationExpiresAt",
                "Reserved bookings require an expiration time",
            );
        }

        const paidStatuses = [
            LiveSessionBookingStatus.CONFIRMED,
            LiveSessionBookingStatus.REFUND_PENDING,
            LiveSessionBookingStatus.REFUNDED,
        ];

        if (paidStatuses.includes(this.status)) {

            if (!this.paymentId) {
                this.invalidate(
                    "paymentId",
                    "Paid bookings require a payment reference",
                );
            }

            if (
                this.status === LiveSessionBookingStatus.CONFIRMED &&
                !this.bookedAt
            ) {
                this.invalidate(
                    "bookedAt",
                    "Confirmed bookings require a booking timestamp",
                );
            }
        }

        if (
            this.status ===
            LiveSessionBookingStatus.REFUNDED &&
            !this.refundedAt
        ) {
            this.invalidate(
                "refundedAt",
                "Refunded bookings require a refund timestamp",
            );
        }
    },
);

// One booking identity per learner and session.
liveSessionBookingSchema.index(
    {
        liveSessionId: 1,
        userId: 1,
    },
    {
        unique: true,
    },
);

// Unique current reservation attempt.
liveSessionBookingSchema.index(
    {
        reservationAttemptId: 1,
    },
    {
        unique: true,
    },
);

// A checkout intent cannot be linked to multiple bookings.
liveSessionBookingSchema.index(
    {
        checkoutIntentId: 1,
    },
    {
        unique: true,
        partialFilterExpression: {
            checkoutIntentId: {
                $type: "objectId",
            },
        },
    },
);

// A payment cannot be associated with multiple bookings.
liveSessionBookingSchema.index(
    {
        paymentId: 1,
    },
    {
        unique: true,
        partialFilterExpression: {
            paymentId: {
                $type: "objectId",
            },
        },
    },
);

// Learner booking history.
liveSessionBookingSchema.index({
    userId: 1,
    createdAt: -1,
});

// Teacher participant management.
liveSessionBookingSchema.index({
    liveSessionId: 1,
    status: 1,
    createdAt: -1,
});

// Expired reservation processing.
liveSessionBookingSchema.index({
    status: 1,
    reservationExpiresAt: 1,
});

// Session-specific expired reservation processing.
liveSessionBookingSchema.index({
    liveSessionId: 1,
    status: 1,
    reservationExpiresAt: 1,
});

export const LiveSessionBookingModel =
    model<LiveSessionBookingDocument>(
        "LiveSessionBooking",
        liveSessionBookingSchema,
    );