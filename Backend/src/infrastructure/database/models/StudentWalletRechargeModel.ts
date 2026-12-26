import {
    Document,
    Schema,
    model,
    Types,
} from "mongoose";

import { StudentWalletRechargeStatus } from "../../../shared/enums/StudentWalletRechargeStatus";

// ============================================
// STUDENT WALLET RECHARGE DOCUMENT
// ============================================

export interface StudentWalletRechargeDocument
    extends Document {
    userId: Types.ObjectId;

    amount: number;

    currency: "INR";

    status: StudentWalletRechargeStatus;

    requestId: string;

    receipt: string;

    razorpayOrderId?: string;

    razorpayPaymentId?: string;

    walletTransactionId?: Types.ObjectId;

    gatewayRequestStartedAt?: Date;

    orderCreatedAt?: Date;

    creditedAt?: Date;

    failureReason?: string;

    // ============================================
    // AUTOMATIC RECOVERY STATE
    // ============================================

    recoveryAttemptCount?: number;

    recoveryLastAttemptAt?: Date;

    recoveryRetryAfter?: Date;

    createdAt: Date;

    updatedAt: Date;
}

// ============================================
// STUDENT WALLET RECHARGE SCHEMA
// ============================================

const studentWalletRechargeSchema =
    new Schema<StudentWalletRechargeDocument>(
        {
            // ============================================
            // RECHARGE OWNER
            // ============================================

            userId: {
                type: Schema.Types.ObjectId,

                ref: "User",

                required: true,

                immutable: true,
            },

            // ============================================
            // RECHARGE FINANCIAL DETAILS
            // ============================================

            amount: {
                type: Number,

                required: true,

                min: 100,

                validate: Number.isSafeInteger,

                immutable: true,
            },

            currency: {
                type: String,

                enum: ["INR"],

                required: true,

                default: "INR",

                immutable: true,
            },

            // ============================================
            // RECHARGE STATUS
            // ============================================

            status: {
                type: String,

                enum: Object.values(
                    StudentWalletRechargeStatus,
                ),

                required: true,

                default:
                    StudentWalletRechargeStatus.INITIATED,
            },

            // ============================================
            // IDEMPOTENCY REQUEST ID
            // ============================================

            requestId: {
                type: String,

                required: true,

                trim: true,

                lowercase: true,

                immutable: true,

                match:
                    /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i,
            },

            // ============================================
            // UNIQUE RAZORPAY RECEIPT
            // ============================================

            receipt: {
                type: String,

                required: true,

                unique: true,

                trim: true,

                maxlength: 40,

                immutable: true,

                match: /^sw_[a-f\d]{24}$/,
            },

            // ============================================
            // RAZORPAY ORDER REFERENCE
            // ============================================

            razorpayOrderId: {
                type: String,

                trim: true,

                minlength: 1,

                maxlength: 200,

                required: false,
            },

            // ============================================
            // RAZORPAY PAYMENT REFERENCE
            // ============================================

            razorpayPaymentId: {
                type: String,

                trim: true,

                minlength: 1,

                maxlength: 200,

                required: false,
            },

            // ============================================
            // WALLET TRANSACTION REFERENCE
            // ============================================

            walletTransactionId: {
                type: Schema.Types.ObjectId,

                ref: "StudentWalletTransaction",

                required: false,
            },

            // ============================================
            // RECHARGE LIFECYCLE TIMESTAMPS
            // ============================================

            gatewayRequestStartedAt: {
                type: Date,

                required: false,
            },

            orderCreatedAt: {
                type: Date,

                required: false,
            },

            creditedAt: {
                type: Date,

                required: false,
            },

            // ============================================
            // FAILURE AND RECONCILIATION REASON
            // ============================================

            failureReason: {
                type: String,

                trim: true,

                maxlength: 500,

                required: false,
            },

            // ============================================
            // AUTOMATIC RECOVERY STATE
            // ============================================

            recoveryAttemptCount: {
                type: Number,

                default: 0,

                min: 0,

                validate: {
                    validator: (value: number): boolean =>
                        Number.isSafeInteger(value),

                    message:
                        "Recharge recovery attempt count must be a safe integer",
                },
            },

            recoveryLastAttemptAt: {
                type: Date,

                required: false,
            },

            recoveryRetryAfter: {
                type: Date,

                required: false,
            },
        },
        {
            timestamps: true,
        },
    );

// ============================================
// VALIDATE RECHARGE LIFECYCLE CONSISTENCY
// ============================================

studentWalletRechargeSchema.pre(
    "validate",

    function () {
        const requiresOrder =
            this.status ===
            StudentWalletRechargeStatus.ORDER_CREATED ||
            this.status ===
            StudentWalletRechargeStatus.CREDITED;

        // ============================================
        // VALIDATE ORDER REFERENCES
        // ============================================

        if (requiresOrder) {
            if (!this.razorpayOrderId) {
                this.invalidate(
                    "razorpayOrderId",

                    "Razorpay order ID is required for this recharge status",
                );
            }

            if (!this.orderCreatedAt) {
                this.invalidate(
                    "orderCreatedAt",

                    "Order creation timestamp is required",
                );
            }
        }

        // ============================================
        // VALIDATE CREDITED RECHARGE
        // ============================================

        if (
            this.status ===
            StudentWalletRechargeStatus.CREDITED
        ) {
            if (!this.razorpayPaymentId) {
                this.invalidate(
                    "razorpayPaymentId",

                    "Credited recharge requires a Razorpay payment ID",
                );
            }

            if (!this.walletTransactionId) {
                this.invalidate(
                    "walletTransactionId",

                    "Credited recharge requires a wallet transaction",
                );
            }

            if (!this.creditedAt) {
                this.invalidate(
                    "creditedAt",

                    "Credited recharge requires a credit timestamp",
                );
            }
        } else {
            // ============================================
            // PREVENT CREDIT REFERENCES IN OTHER STATES
            // ============================================

            if (this.walletTransactionId) {
                this.invalidate(
                    "walletTransactionId",

                    "Only credited recharges can reference a wallet transaction",
                );
            }

            if (this.creditedAt) {
                this.invalidate(
                    "creditedAt",

                    "Only credited recharges can have a credit timestamp",
                );
            }
        }
    },
);

// ============================================
// UNIQUE RECHARGE REQUEST INDEX
// ============================================

studentWalletRechargeSchema.index(
    {
        userId: 1,

        requestId: 1,
    },
    {
        unique: true,
    },
);

// ============================================
// UNIQUE RAZORPAY ORDER INDEX
// ============================================

studentWalletRechargeSchema.index(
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

// ============================================
// UNIQUE RAZORPAY PAYMENT INDEX
// ============================================

studentWalletRechargeSchema.index(
    {
        razorpayPaymentId: 1,
    },
    {
        unique: true,

        partialFilterExpression: {
            razorpayPaymentId: {
                $type: "string",
            },
        },
    },
);

// ============================================
// UNIQUE WALLET TRANSACTION INDEX
// ============================================

studentWalletRechargeSchema.index(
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
// RECHARGE HISTORY INDEX
// ============================================

studentWalletRechargeSchema.index({
    userId: 1,

    createdAt: -1,

    _id: -1,
});

// ============================================
// GATEWAY REQUEST RECOVERY INDEX
// ============================================

studentWalletRechargeSchema.index({
    status: 1,

    gatewayRequestStartedAt: 1,

    _id: 1,
});

// ============================================
// RECOVERY SCHEDULING INDEX
// ============================================

studentWalletRechargeSchema.index({
    status: 1,

    recoveryRetryAfter: 1,

    _id: 1,
});

// ============================================
// EXPORT STUDENT WALLET RECHARGE MODEL
// ============================================

export const StudentWalletRechargeModel =
    model<StudentWalletRechargeDocument>(
        "StudentWalletRecharge",

        studentWalletRechargeSchema,
    );