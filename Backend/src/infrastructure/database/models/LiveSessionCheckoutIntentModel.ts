import {
    Document,
    Schema,
    model,
    Types,
} from "mongoose";

import { LiveSessionCheckoutIntentStatus } from "../../../shared/enums/LiveSessionCheckoutIntentStatus";

import { LiveSessionCheckoutIntentPolicy } from "../../../domain/policies/LiveSessionCheckoutIntentPolicy";

import { LiveSessionPolicy } from "../../../domain/policies/LiveSessionPolicy";

export interface LiveSessionCheckoutIntentDocument
    extends Document {

    bookingId: Types.ObjectId;

    liveSessionId: Types.ObjectId;

    userId: Types.ObjectId;

    reservationAttemptId: string;

    amount: number;

    currency: "INR";

    reservationExpiresAt: Date;

    receipt: string;

    razorpayOrderId?: string;

    paymentId?: Types.ObjectId;

    status: LiveSessionCheckoutIntentStatus;

    gatewayRequestStartedAt?: Date;

    orderCreatedAt?: Date;

    completedAt?: Date;

    failedAt?: Date;

    reconciliationRequiredAt?: Date;

    failureReason?: string;

    createdAt: Date;

    updatedAt: Date;
}

const liveSessionCheckoutIntentSchema =
    new Schema<LiveSessionCheckoutIntentDocument>(
        {
            // ============================================
            // CHECKOUT IDENTITY
            // ============================================

            bookingId: {
                type: Schema.Types.ObjectId,
                ref: "LiveSessionBooking",
                required: true,
                immutable: true,
            },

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
                immutable: true,
                lowercase: true,
                trim: true,
                match: /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
            },

            // ============================================
            // PRICING SNAPSHOT
            // ============================================

            amount: {
                type: Number,
                required: true,
                immutable: true,
                min: LiveSessionPolicy.MIN_PRICE,
                validate: Number.isSafeInteger,
            },

            currency: {
                type: String,
                enum: ["INR"],
                required: true,
                immutable: true,
                default: "INR",
            },

            reservationExpiresAt: {
                type: Date,
                required: true,
                immutable: true,
            },

            // ============================================
            // GATEWAY IDENTITY
            // ============================================

            receipt: {
                type: String,
                required: true,
                immutable: true,
                trim: true,
                maxlength: 40,
            },

            razorpayOrderId: {
                type: String,
                trim: true,
                minlength: 1,
            },

            paymentId: {
                type: Schema.Types.ObjectId,
                ref: "Payment",
            },

            // ============================================
            // CHECKOUT LIFECYCLE
            // ============================================

            status: {
                type: String,
                enum: Object.values(
                    LiveSessionCheckoutIntentStatus,
                ),
                required: true,
                default:
                    LiveSessionCheckoutIntentStatus.CLAIMED,
            },

            gatewayRequestStartedAt: {
                type: Date,
            },

            orderCreatedAt: {
                type: Date,
            },

            completedAt: {
                type: Date,
            },

            failedAt: {
                type: Date,
            },

            reconciliationRequiredAt: {
                type: Date,
            },

            failureReason: {
                type: String,
                trim: true,
                maxlength: 1000,
            },
        },
        {
            timestamps: true,
        },
    );

// ============================================
// DOCUMENT VALIDATION
// ============================================

liveSessionCheckoutIntentSchema.pre(
    "validate",
    function () {

        try {
            LiveSessionCheckoutIntentPolicy.validateReceipt(
                this.receipt,
                this.reservationAttemptId,
            );
        } catch (error) {
            this.invalidate(
                "receipt",
                error instanceof Error
                    ? error.message
                    : "Invalid checkout receipt",
            );
        }

        if (
            this.status ===
            LiveSessionCheckoutIntentStatus.CLAIMED
        ) {
            if (
                this.gatewayRequestStartedAt ||
                this.razorpayOrderId ||
                this.paymentId
            ) {
                this.invalidate(
                    "status",
                    "Claimed checkout cannot contain gateway execution details",
                );
            }
        }

        const gatewayStartedStatuses = [
            LiveSessionCheckoutIntentStatus.CREATING,
            LiveSessionCheckoutIntentStatus.ORDER_CREATED,
            LiveSessionCheckoutIntentStatus.RECONCILIATION_REQUIRED,
            LiveSessionCheckoutIntentStatus.COMPLETED,
        ];

        if (
            gatewayStartedStatuses.includes(this.status) &&
            !this.gatewayRequestStartedAt
        ) {
            this.invalidate(
                "gatewayRequestStartedAt",
                "Checkout requires a gateway request timestamp",
            );
        }

        const orderRequiredStatuses = [
            LiveSessionCheckoutIntentStatus.ORDER_CREATED,
            LiveSessionCheckoutIntentStatus.COMPLETED,
        ];

        if (orderRequiredStatuses.includes(this.status)) {

            if (!this.razorpayOrderId) {
                this.invalidate(
                    "razorpayOrderId",
                    "Checkout requires a Razorpay order reference",
                );
            }

            if (!this.paymentId) {
                this.invalidate(
                    "paymentId",
                    "Checkout requires a payment reference",
                );
            }

            if (!this.orderCreatedAt) {
                this.invalidate(
                    "orderCreatedAt",
                    "Checkout requires an order creation timestamp",
                );
            }
        }

        if (
            this.status ===
            LiveSessionCheckoutIntentStatus.COMPLETED &&
            !this.completedAt
        ) {
            this.invalidate(
                "completedAt",
                "Completed checkout requires a completion timestamp",
            );
        }

        if (
            this.status ===
            LiveSessionCheckoutIntentStatus.FAILED
        ) {
            if (!this.failedAt) {
                this.invalidate(
                    "failedAt",
                    "Failed checkout requires a failure timestamp",
                );
            }

            if (!this.failureReason) {
                this.invalidate(
                    "failureReason",
                    "Failed checkout requires a failure reason",
                );
            }
        }

        if (
            this.status ===
            LiveSessionCheckoutIntentStatus.RECONCILIATION_REQUIRED &&
            !this.reconciliationRequiredAt
        ) {
            this.invalidate(
                "reconciliationRequiredAt",
                "Checkout requires a reconciliation timestamp",
            );
        }
    },
);

// ============================================
// UNIQUE INDEXES
// ============================================

// One checkout intent per reservation attempt.

liveSessionCheckoutIntentSchema.index(
    {
        reservationAttemptId: 1,
    },
    {
        unique: true,
    },
);

// One local checkout intent per receipt.

liveSessionCheckoutIntentSchema.index(
    {
        receipt: 1,
    },
    {
        unique: true,
    },
);

// One checkout intent per Razorpay order.

liveSessionCheckoutIntentSchema.index(
    {
        razorpayOrderId: 1,
    },
    {
        unique: true,
        partialFilterExpression: {
            razorpayOrderId: {
                $type: "string",
            },
        },
    },
);

// One checkout intent per local payment.

liveSessionCheckoutIntentSchema.index(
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

// ============================================
// QUERY INDEXES
// ============================================

// Checkout history for a booking.

liveSessionCheckoutIntentSchema.index({
    bookingId: 1,
    createdAt: -1,
});

// Learner checkout history.

liveSessionCheckoutIntentSchema.index({
    userId: 1,
    createdAt: -1,
});

// Recovery worker queries.

liveSessionCheckoutIntentSchema.index({
    status: 1,
    updatedAt: 1,
});

// Session-specific checkout investigation.

liveSessionCheckoutIntentSchema.index({
    liveSessionId: 1,
    status: 1,
});

liveSessionCheckoutIntentSchema.index({
    status: 1,
    reservationExpiresAt: 1,
    _id: 1,
});

liveSessionCheckoutIntentSchema.index({
    status: 1,
    gatewayRequestStartedAt: 1,
    _id: 1,
});

// ============================================
// MODEL
// ============================================

export const LiveSessionCheckoutIntentModel =
    model<LiveSessionCheckoutIntentDocument>(
        "LiveSessionCheckoutIntent",
        liveSessionCheckoutIntentSchema,
    );