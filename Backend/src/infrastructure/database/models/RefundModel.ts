import {
    Document,
    Schema,
    model,
    Types,
} from "mongoose";

import { RefundStatus } from "../../../shared/enums/RefundStatus";

import { RefundDestination } from "../../../shared/enums/RefundDestination";

// ============================================
// REFUND DOCUMENT
// ============================================

export interface RefundDocument extends Document {
    paymentId: Types.ObjectId;

    userId: Types.ObjectId;

    requestId: string;

    destination?: RefundDestination;

    razorpayRefundId?: string;

    walletTransactionId?: Types.ObjectId;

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

// ============================================
// REFUND SCHEMA
// ============================================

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

        // ============================================
        // REFUND DESTINATION
        // ============================================

        destination: {
            type: String,

            enum: Object.values(
                RefundDestination,
            ),

            immutable: true,
        },

        // ============================================
        // RAZORPAY REFUND REFERENCE
        // ============================================

        razorpayRefundId: {
            type: String,

            trim: true,
        },

        // ============================================
        // WALLET REFUND REFERENCE
        // ============================================

        walletTransactionId: {
            type: Schema.Types.ObjectId,

            ref: "StudentWalletTransaction",
        },

        // ============================================
        // REFUND AMOUNT
        // ============================================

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

        // ============================================
        // REFUND REASON AND STATUS
        // ============================================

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

        // ============================================
        // REFUND REQUEST INFORMATION
        // ============================================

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

// ============================================
// VALIDATE REFUND CONSISTENCY
// ============================================

refundSchema.pre("validate", function () {
    // Legacy refund records without a destination
    // must continue using Razorpay.

    const destination =
        this.destination ??
        RefundDestination.RAZORPAY;

    // ============================================
    // VALIDATE WALLET REFUND REFERENCES
    // ============================================

    if (
        destination ===
        RefundDestination.STUDENT_WALLET
    ) {
        if (this.razorpayRefundId) {
            this.invalidate(
                "razorpayRefundId",

                "Wallet refunds cannot contain a Razorpay refund reference",
            );
        }

        if (
            this.status === RefundStatus.PROCESSED &&
            !this.walletTransactionId
        ) {
            this.invalidate(
                "walletTransactionId",

                "Processed wallet refunds require a wallet transaction reference",
            );
        }
    }

    // ============================================
    // VALIDATE RAZORPAY REFUND REFERENCES
    // ============================================

    if (
        destination ===
        RefundDestination.RAZORPAY
    ) {
        if (this.walletTransactionId) {
            this.invalidate(
                "walletTransactionId",

                "Razorpay refunds cannot contain a wallet transaction reference",
            );
        }

        if (
            this.status === RefundStatus.PROCESSED &&
            !this.razorpayRefundId
        ) {
            this.invalidate(
                "razorpayRefundId",

                "Processed Razorpay refunds require a gateway refund reference",
            );
        }
    }

    // ============================================
    // VALIDATE PROCESSED REFUND TIMESTAMP
    // ============================================

    if (
        this.status === RefundStatus.PROCESSED &&
        !this.processedAt
    ) {
        this.invalidate(
            "processedAt",

            "Processed refunds require a processing timestamp",
        );
    }
});

// ============================================
// UNIQUE RAZORPAY REFUND REFERENCE
// ============================================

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

// ============================================
// UNIQUE WALLET TRANSACTION REFERENCE
// ============================================

refundSchema.index(
    {
        walletTransactionId: 1,
    },
    {
        unique: true,

        partialFilterExpression: {
            walletTransactionId: {
                $type: "objectId",
            },
        },
    },
);

// ============================================
// PAYMENT REFUND HISTORY
// ============================================

refundSchema.index({
    paymentId: 1,

    createdAt: -1,
});

// ============================================
// LEARNER REFUND HISTORY
// ============================================

refundSchema.index({
    userId: 1,

    createdAt: -1,
});

// ============================================
// REFUND RECONCILIATION AND ADMIN FILTERING
// ============================================

refundSchema.index({
    status: 1,

    createdAt: 1,
});

// ============================================
// ADMIN REFUND HISTORY
// ============================================

refundSchema.index({
    createdAt: -1,
});

// ============================================
// EXPORT REFUND MODEL
// ============================================

export const RefundModel =
    model<RefundDocument>(
        "Refund",

        refundSchema,
    );