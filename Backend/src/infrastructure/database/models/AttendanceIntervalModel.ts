import {
    Document,
    Schema,
    model,
    Types,
} from "mongoose";

export interface AttendanceIntervalDocument
    extends Document {

    attendanceId: Types.ObjectId;

    connectionId: string;

    joinedAt: Date;

    leftAt?: Date;

    durationSeconds?: number;

    createdAt: Date;

    updatedAt: Date;
}

const attendanceIntervalSchema =
    new Schema<AttendanceIntervalDocument>(
        {
            attendanceId: {
                type: Schema.Types.ObjectId,
                ref: "LiveSessionAttendance",
                required: true,
                immutable: true,
            },

            connectionId: {
                type: String,
                required: true,
                trim: true,
                unique: true,
                immutable: true,
            },

            joinedAt: {
                type: Date,
                required: true,
                immutable: true,
            },

            leftAt: {
                type: Date,
            },

            durationSeconds: {
                type: Number,
                min: 0,
                validate: Number.isSafeInteger,
            },
        },
        {
            timestamps: true,
        },
    );

attendanceIntervalSchema.pre(
    "validate",
    function () {
        if (!this.leftAt) {
            if (this.durationSeconds !== undefined) {
                this.invalidate(
                    "durationSeconds",
                    "Open intervals cannot have a final duration",
                );
            }

            return;
        }

        if (!this.joinedAt) {
            this.invalidate(
                "joinedAt",
                "Connection start time is required",
            );

            return;
        }

        const joinedAt = this.joinedAt.getTime();

        const leftAt = this.leftAt.getTime();

        if (
            !Number.isFinite(joinedAt) ||
            !Number.isFinite(leftAt) ||
            leftAt < joinedAt
        ) {
            this.invalidate(
                "leftAt",
                "Connection end cannot precede its start",
            );

            return;
        }

        const expectedDuration = Math.floor(
            (leftAt - joinedAt) / 1000,
        );

        if (
            this.durationSeconds !==
            expectedDuration
        ) {
            this.invalidate(
                "durationSeconds",
                "Interval duration does not match connection timestamps",
            );
        }
    },
);

// Retrieve intervals in chronological order.
attendanceIntervalSchema.index({
    attendanceId: 1,
    joinedAt: 1,
});

// Retrieve intervals that require finalization.
attendanceIntervalSchema.index({
    attendanceId: 1,
    leftAt: 1,
});

export const AttendanceIntervalModel =
    model<AttendanceIntervalDocument>(
        "AttendanceInterval",
        attendanceIntervalSchema,
    );