import {
    Document,
    Schema,
    model,
    Types,
} from "mongoose";

export interface LiveSessionAttendanceDocument
    extends Document {

    liveSessionId: Types.ObjectId;

    userId: Types.ObjectId;

    isHost: boolean;

    firstJoinedAt?: Date;

    lastLeftAt?: Date;

    totalDurationSeconds: number;

    createdAt: Date;

    updatedAt: Date;
}

const liveSessionAttendanceSchema =
    new Schema<LiveSessionAttendanceDocument>(
        {
            liveSessionId: {
                type: Schema.Types.ObjectId,
                ref: "LiveSession",
                required: true,
                immutable: true,
            },

            userId: {
                type: Schema.Types.ObjectId,
                ref: "User",
                required: true,
                immutable: true,
            },

            isHost: {
                type: Boolean,
                required: true,
                immutable: true,
            },

            firstJoinedAt: {
                type: Date,
            },

            lastLeftAt: {
                type: Date,
            },

            totalDurationSeconds: {
                type: Number,
                required: true,
                min: 0,
                default: 0,
                validate: Number.isSafeInteger,
            },
        },
        {
            timestamps: true,
        },
    );

// One attendance summary per participant and session.
liveSessionAttendanceSchema.index(
    {
        liveSessionId: 1,
        userId: 1,
    },
    {
        unique: true,
    },
);

// Only one host attendance summary per session.
liveSessionAttendanceSchema.index(
    {
        liveSessionId: 1,
        isHost: 1,
    },
    {
        unique: true,
        partialFilterExpression: {
            isHost: true,
        },
    },
);

// Participant attendance history.
liveSessionAttendanceSchema.index({
    userId: 1,
    createdAt: -1,
});

export const LiveSessionAttendanceModel =
    model<LiveSessionAttendanceDocument>(
        "LiveSessionAttendance",
        liveSessionAttendanceSchema,
    );