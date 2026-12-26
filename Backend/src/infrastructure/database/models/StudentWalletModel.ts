import {
    Document,
    Schema,
    model,
    Types,
} from "mongoose";

// ============================================
// STUDENT WALLET DOCUMENT
// ============================================

export interface StudentWalletDocument extends Document {
    userId: Types.ObjectId;

    availableBalance: number;

    totalRecharged: number;

    totalRefunded: number;

    totalSpent: number;

    totalRechargeReversed: number;

    currency: "INR";

    createdAt: Date;

    updatedAt: Date;
}

// ============================================
// STUDENT WALLET SCHEMA
// ============================================

const studentWalletSchema =
    new Schema<StudentWalletDocument>(
        {
            // ============================================
            // WALLET OWNER
            // ============================================

            userId: {
                type: Schema.Types.ObjectId,

                ref: "User",

                required: true,

                unique: true,

                immutable: true,
            },

            // ============================================
            // AVAILABLE BALANCE
            // ============================================

            availableBalance: {
                type: Number,

                required: true,

                default: 0,

                min: 0,

                validate: Number.isSafeInteger,
            },

            // ============================================
            // LIFETIME RECHARGES
            // ============================================

            totalRecharged: {
                type: Number,

                required: true,

                default: 0,

                min: 0,

                validate: Number.isSafeInteger,
            },

            // ============================================
            // LIFETIME REFUNDS
            // ============================================

            totalRefunded: {
                type: Number,

                required: true,

                default: 0,

                min: 0,

                validate: Number.isSafeInteger,
            },

            // ============================================
            // LIFETIME PURCHASES
            // ============================================

            totalSpent: {
                type: Number,

                required: true,

                default: 0,

                min: 0,

                validate: Number.isSafeInteger,
            },

            // ============================================
            // RECHARGE REVERSALS
            // ============================================

            totalRechargeReversed: {
                type: Number,

                required: true,

                default: 0,

                min: 0,

                validate: Number.isSafeInteger,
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
            timestamps: true,
        },
    );

// ============================================
// EXPORT MODEL
// ============================================

export const StudentWalletModel =
    model<StudentWalletDocument>(
        "StudentWallet",
        studentWalletSchema,
    );