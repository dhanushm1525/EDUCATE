import {
    Document,
    Schema,
    model,
    Types,
} from "mongoose";

import { RefundStatus } from "../../../shared/enums/RefundStatus";

export interface RefundDocument extends Document {
    paymentId: Types.ObjectId;

    userId: Types.ObjectId;

    requestId: string;

    razorpayRefundId?: string;

    amount: number;

    currency: "INR";

    reason: string;

    status: RefundStatus;

    requestedBy: Types.ObjectId;

    requestedAt: Date;

    processedAt?: Date;

    failureReason?: string;

    createdAt: Date;

    updatedAt: Date;
}

const refundSchema = new Schema<RefundDocument>(
    {
        paymentId: {
            type: Schema.Types.ObjectId,
            ref: "Payment",
            required: true,
            immutable: true,
        },

        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true,
        },

        requestId: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            immutable: true,
        },

        razorpayRefundId: {
            type: String,
            trim: true,
        },

        amount: {
            type: Number,
            required: true,
            min: 1,
            immutable: true,
            validate: Number.isSafeInteger,
        },

        currency: {
            type: String,
            enum: ["INR"],
            required: true,
            default: "INR",
            immutable: true,
        },

        reason: {
            type: String,
            required: true,
            trim: true,
            maxlength: 500,
            immutable: true,
        },

        status: {
            type: String,
            enum: Object.values(RefundStatus),
            required: true,
            default: RefundStatus.REQUESTED,
        },

        requestedBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true,
        },

        requestedAt: {
            type: Date,
            required: true,
            default: Date.now,
            immutable: true,
        },

        processedAt: {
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

refundSchema.pre("validate", function () {
    if (this.status === RefundStatus.PROCESSED) {
        if (!this.razorpayRefundId) {
            this.invalidate(
                "razorpayRefundId",
                "Processed refunds require a gateway refund reference",
            );
        }

        if (!this.processedAt) {
            this.invalidate(
                "processedAt",
                "Processed refunds require a processing timestamp",
            );
        }
    }
});

// Prevent duplicate gateway refund references.
refundSchema.index(
    {
        razorpayRefundId: 1,
    },
    {
        unique: true,
        partialFilterExpression: {
            razorpayRefundId: {
                $type: "string",
            },
        },
    },
);

// Retrieve refund history for a payment.
refundSchema.index({
    paymentId: 1,
    createdAt: -1,
});

// Learner refund history.
refundSchema.index({
    userId: 1,
    createdAt: -1,
});

// Background reconciliation and admin filtering.
refundSchema.index({
    status: 1,
    createdAt: 1,
});

// Admin refund history.
refundSchema.index({
    createdAt: -1,
});

export const RefundModel =
    model<RefundDocument>(
        "Refund",
        refundSchema,
    );