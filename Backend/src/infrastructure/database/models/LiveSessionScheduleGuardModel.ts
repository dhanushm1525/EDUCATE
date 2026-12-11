import {
    Document,
    Schema,
    model,
    Types,
} from "mongoose";

export interface LiveSessionScheduleGuardDocument
    extends Document {

    teacherId: Types.ObjectId;

    version: number;

    createdAt: Date;

    updatedAt: Date;
}

const liveSessionScheduleGuardSchema =
    new Schema<LiveSessionScheduleGuardDocument>(
        {
            teacherId: {
                type: Schema.Types.ObjectId,
                ref: "User",
                required: true,
                immutable: true,
            },

            version: {
                type: Number,
                required: true,
                default: 0,
                min: 0,
                validate: {
                    validator: Number.isSafeInteger,
                    message:
                        "Schedule guard version must be a safe integer",
                },
            },
        },
        {
            timestamps: true,
        },
    );

liveSessionScheduleGuardSchema.index(
    {
        teacherId: 1,
    },
    {
        unique: true,
    },
);

export const LiveSessionScheduleGuardModel =
    model<LiveSessionScheduleGuardDocument>(
        "LiveSessionScheduleGuard",
        liveSessionScheduleGuardSchema,
    );