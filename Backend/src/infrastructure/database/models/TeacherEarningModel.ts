import {
    Document,
    Schema,
    model,
    Types,
} from "mongoose";

import { RevenueSourceType } from "../../../shared/enums/RevenueSourceType";
import { EarningStatus } from "../../../shared/enums/EarningStatus";

export interface TeacherEarningDocument extends Document {
    paymentId: Types.ObjectId;

    sourceType: RevenueSourceType;
    sourceId: Types.ObjectId;

    teacherId: Types.ObjectId;
    learnerId: Types.ObjectId;

    grossAmount: number;
    commissionPercentage: number;
    commissionAmount: number;
    teacherAmount: number;

    currency: "INR";

    status: EarningStatus;

    availableAt?: Date;
    reversedAt?: Date;

    createdAt: Date;
    updatedAt: Date;
}

const teacherEarningSchema = new Schema<TeacherEarningDocument>(
    {
        paymentId: {
            type: Schema.Types.ObjectId,
            ref: "Payment",
            required: true,
            unique: true,
            immutable: true,
        },

        sourceType: {
            type: String,
            enum: Object.values(RevenueSourceType),
            required: true,
            immutable: true,
        },

        sourceId: {
            type: Schema.Types.ObjectId,
            required: true,
            immutable: true,
        },

        teacherId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true,
        },

        learnerId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true,
        },

        grossAmount: {
            type: Number,
            required: true,
            min: 1,
            immutable: true,
            validate: Number.isSafeInteger,
        },

        commissionPercentage: {
            type: Number,
            required: true,
            enum: [20],
            immutable: true,
        },

        commissionAmount: {
            type: Number,
            required: true,
            min: 0,
            immutable: true,
            validate: Number.isSafeInteger,
        },

        teacherAmount: {
            type: Number,
            required: true,
            min: 0,
            immutable: true,
            validate: Number.isSafeInteger,
        },

        currency: {
            type: String,
            enum: ["INR"],
            default: "INR",
            required: true,
            immutable: true,
        },

        status: {
            type: String,
            enum: Object.values(EarningStatus),
            required: true,
        },

        availableAt: {
            type: Date,
        },

        reversedAt: {
            type: Date,
        },
    },
    {
        timestamps: true,
    },
);

teacherEarningSchema.index({
    teacherId: 1,
    createdAt: -1,
});

teacherEarningSchema.index({
    sourceType: 1,
    sourceId: 1,
});

teacherEarningSchema.index({
    teacherId: 1,
    status: 1,
});

teacherEarningSchema.index({
    createdAt: -1,
});

export const TeacherEarningModel =
    model<TeacherEarningDocument>(
        "TeacherEarning",
        teacherEarningSchema,
    );