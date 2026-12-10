import {
    Document,
    Schema,
    model,
    Types,
} from "mongoose";

export interface WalletDocument extends Document {
    userId: Types.ObjectId;

    availableBalance: number;
    pendingBalance: number;
    reservedBalance: number;

    totalEarned: number;
    totalReversed: number;
    totalWithdrawn: number;

    currency: "INR";

    createdAt: Date;
    updatedAt: Date;
}

const walletSchema = new Schema<WalletDocument>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true,
            immutable: true,
        },

        availableBalance: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
            validate: Number.isSafeInteger,
        },

        pendingBalance: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
            validate: Number.isSafeInteger,
        },

        reservedBalance: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
            validate: Number.isSafeInteger,
        },

        totalEarned: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
            validate: Number.isSafeInteger,
        },

        totalReversed: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
            validate: Number.isSafeInteger,
        },

        totalWithdrawn: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
            validate: Number.isSafeInteger,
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
        timestamps: true,
    },
);

export const WalletModel =
    model<WalletDocument>(
        "Wallet",
        walletSchema,
    );