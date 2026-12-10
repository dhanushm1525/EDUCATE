import {
    Document,
    Schema,
    model,
    Types,
} from "mongoose";

import { PayoutStatus } from "../../../shared/enums/PayoutStatus";

export interface PayoutRequestDocument extends Document {
    teacherId: Types.ObjectId;
    walletId: Types.ObjectId;

    amount: number;
    currency: "INR";

    status: PayoutStatus;

    settlementReference?: string;
    rejectionReason?: string;

    reviewedBy?: Types.ObjectId;
    reviewedAt?: Date;

    settledBy?: Types.ObjectId;
    settledAt?: Date;

    createdAt: Date;
    updatedAt: Date;
}

const payoutRequestSchema =
    new Schema<PayoutRequestDocument>(
        {
            teacherId: {
                type: Schema.Types.ObjectId,
                ref: "User",
                required: true,
                immutable: true,
            },

            walletId: {
                type: Schema.Types.ObjectId,
                ref: "Wallet",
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

            currency: {
                type: String,
                enum: ["INR"],
                required: true,
                default: "INR",
                immutable: true,
            },

            status: {
                type: String,
                enum: Object.values(PayoutStatus),
                required: true,
                default: PayoutStatus.PENDING,
            },

            settlementReference: {
                type: String,
                trim: true,
                minlength: 1,
                maxlength: 200,
            },

            rejectionReason: {
                type: String,
                trim: true,
                maxlength: 500,
            },

            reviewedBy: {
                type: Schema.Types.ObjectId,
                ref: "User",
            },

            reviewedAt: {
                type: Date,
            },

            settledBy: {
                type: Schema.Types.ObjectId,
                ref: "User",
            },

            settledAt: {
                type: Date,
            },
        },
        {
            timestamps: true,
        },
    );

payoutRequestSchema.index({
    teacherId: 1,
    createdAt: -1,
});

payoutRequestSchema.index({
    status: 1,
    createdAt: -1,
});

payoutRequestSchema.index(
    {
        settlementReference: 1,
    },
    {
        unique: true,
        partialFilterExpression: {
            settlementReference: {
                $type: "string",
            },
        },
    },
);

export const PayoutRequestModel =
    model<PayoutRequestDocument>(
        "PayoutRequest",
        payoutRequestSchema,
    );