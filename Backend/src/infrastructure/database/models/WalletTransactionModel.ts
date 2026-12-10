import {
    Document,
    Schema,
    model,
    Types,
} from "mongoose";

import { WalletTransactionType } from "../../../shared/enums/WalletTransactionType";

export interface WalletTransactionDocument extends Document {
    walletId: Types.ObjectId;
    userId: Types.ObjectId;

    type: WalletTransactionType;

    amount: number;

    availableBalanceChange: number;
    pendingBalanceChange: number;
    reservedBalanceChange: number;

    availableBalanceAfter: number;
    pendingBalanceAfter: number;
    reservedBalanceAfter: number;

    referenceId: Types.ObjectId;

    idempotencyKey: string;

    description: string;

    currency: "INR";

    createdAt: Date;
}

const walletTransactionSchema =
    new Schema<WalletTransactionDocument>(
        {
            walletId: {
                type: Schema.Types.ObjectId,
                ref: "Wallet",
                required: true,
                immutable: true,
            },

            userId: {
                type: Schema.Types.ObjectId,
                ref: "User",
                required: true,
                immutable: true,
            },

            type: {
                type: String,
                enum: Object.values(
                    WalletTransactionType,
                ),
                required: true,
                immutable: true,
            },

            amount: {
                type: Number,
                required: true,
                min: 1,
                immutable: true,
                validate: Number.isSafeInteger,
            },

            availableBalanceChange: {
                type: Number,
                required: true,
                immutable: true,
                validate: Number.isSafeInteger,
            },

            pendingBalanceChange: {
                type: Number,
                required: true,
                immutable: true,
                validate: Number.isSafeInteger,
            },

            reservedBalanceChange: {
                type: Number,
                required: true,
                immutable: true,
                validate: Number.isSafeInteger,
            },

            availableBalanceAfter: {
                type: Number,
                required: true,
                min: 0,
                immutable: true,
                validate: Number.isSafeInteger,
            },

            pendingBalanceAfter: {
                type: Number,
                required: true,
                min: 0,
                immutable: true,
                validate: Number.isSafeInteger,
            },

            reservedBalanceAfter: {
                type: Number,
                required: true,
                min: 0,
                immutable: true,
                validate: Number.isSafeInteger,
            },

            referenceId: {
                type: Schema.Types.ObjectId,
                required: true,
                immutable: true,
            },

            idempotencyKey: {
                type: String,
                required: true,
                unique: true,
                immutable: true,
                trim: true,
            },

            description: {
                type: String,
                required: true,
                trim: true,
                maxlength: 500,
                immutable: true,
            },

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

walletTransactionSchema.index({
    userId: 1,
    createdAt: -1,
});

walletTransactionSchema.index({
    walletId: 1,
    createdAt: -1,
});

walletTransactionSchema.index({
    referenceId: 1,
    type: 1,
});

export const WalletTransactionModel =
    model<WalletTransactionDocument>(
        "WalletTransaction",
        walletTransactionSchema,
    );