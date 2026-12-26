import {
    Document,
    Schema,
    model,
    Types,
} from "mongoose";

import { StudentWalletTransactionType } from "../../../shared/enums/StudentWalletTransactionType";

// ============================================
// TRANSACTION DOCUMENT
// ============================================

export interface StudentWalletTransactionDocument
    extends Document {
    walletId: Types.ObjectId;

    userId: Types.ObjectId;

    type: StudentWalletTransactionType;

    amount: number;

    balanceChange: number;

    balanceBefore: number;

    balanceAfter: number;

    referenceId: string;

    idempotencyKey: string;

    description: string;

    currency: "INR";

    createdAt: Date;
}

// ============================================
// TRANSACTION SCHEMA
// ============================================

const studentWalletTransactionSchema =
    new Schema<StudentWalletTransactionDocument>(
        {
            walletId: {
                type: Schema.Types.ObjectId,

                ref: "StudentWallet",

                required: true,

                immutable: true,
            },

            userId: {
                type: Schema.Types.ObjectId,

                ref: "User",

                required: true,

                immutable: true,
            },

            // ============================================
            // TRANSACTION TYPE
            // ============================================

            type: {
                type: String,

                enum: Object.values(
                    StudentWalletTransactionType,
                ),

                required: true,

                immutable: true,
            },

            // ============================================
            // TRANSACTION AMOUNT
            // ============================================

            amount: {
                type: Number,

                required: true,

                min: 1,

                validate: Number.isSafeInteger,

                immutable: true,
            },

            balanceChange: {
                type: Number,

                required: true,

                validate: Number.isSafeInteger,

                immutable: true,
            },

            // ============================================
            // BALANCE SNAPSHOTS
            // ============================================

            balanceBefore: {
                type: Number,

                required: true,

                min: 0,

                validate: Number.isSafeInteger,

                immutable: true,
            },

            balanceAfter: {
                type: Number,

                required: true,

                min: 0,

                validate: Number.isSafeInteger,

                immutable: true,
            },

            // ============================================
            // TRANSACTION REFERENCES
            // ============================================

            referenceId: {
                type: String,

                required: true,

                trim: true,

                maxlength: 200,

                immutable: true,
            },

            idempotencyKey: {
                type: String,

                required: true,

                trim: true,

                maxlength: 200,

                unique: true,

                immutable: true,
            },

            description: {
                type: String,

                required: true,

                trim: true,

                maxlength: 500,

                immutable: true,
            },

            // ============================================
            // CURRENCY
            // ============================================

            currency: {
                type: String,

                enum: ["INR"],

                required: true,

                default: "INR",

                immutable: true,
            },
        },
        {
            timestamps: {
                createdAt: true,

                updatedAt: false,
            },
        },
    );

// ============================================
// VALIDATE TRANSACTION CONSISTENCY
// ============================================

studentWalletTransactionSchema.pre(
    "validate",
    function () {
        const isCredit =
            this.type ===
            StudentWalletTransactionType.RECHARGE ||
            this.type ===
            StudentWalletTransactionType.LIVE_SESSION_REFUND;

        const expectedBalanceChange =
            isCredit ? this.amount : -this.amount;

        if (
            this.balanceChange !== expectedBalanceChange
        ) {
            this.invalidate(
                "balanceChange",
                "Balance change does not match transaction type and amount",
            );
        }

        const expectedBalanceAfter =
            this.balanceBefore + this.balanceChange;

        if (
            !Number.isSafeInteger(expectedBalanceAfter) ||
            expectedBalanceAfter < 0 ||
            this.balanceAfter !== expectedBalanceAfter
        ) {
            this.invalidate(
                "balanceAfter",
                "Transaction balance snapshot is inconsistent",
            );
        }
    },
);

// ============================================
// TRANSACTION HISTORY INDEXES
// ============================================

// Paginated transaction history.

studentWalletTransactionSchema.index({
    userId: 1,

    createdAt: -1,

    _id: -1,
});

// Transaction history filtered by type.

studentWalletTransactionSchema.index({
    userId: 1,

    type: 1,

    createdAt: -1,

    _id: -1,
});

// Transactions belonging to a wallet.

studentWalletTransactionSchema.index({
    walletId: 1,

    createdAt: -1,

    _id: -1,
});

// Related financial records.

studentWalletTransactionSchema.index({
    referenceId: 1,

    type: 1,
});

// ============================================
// EXPORT MODEL
// ============================================

export const StudentWalletTransactionModel =
    model<StudentWalletTransactionDocument>(
        "StudentWalletTransaction",
        studentWalletTransactionSchema,
    );