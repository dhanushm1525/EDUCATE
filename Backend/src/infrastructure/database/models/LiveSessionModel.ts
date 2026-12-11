import {
    Document,
    Schema,
    model,
    Types,
} from "mongoose";

import { LiveSessionStatus } from "../../../shared/enums/LiveSessionStatus";

import { LiveSessionCompletionStatus } from "../../../shared/enums/LiveSessionCompletionStatus";

import { LiveSessionPolicy } from "../../../domain/policies/LiveSessionPolicy";

export interface LiveSessionDocument extends Document {
    teacherId: Types.ObjectId;

    categoryId: Types.ObjectId;

    title: string;

    description: string;

    thumbnailKey?: string;

    language: string;

    objectives: string[];

    requirements: string[];

    price: number;

    currency: "INR";

    scheduledStartAt: Date;

    scheduledEndAt: Date;

    durationMinutes: number;

    maxParticipants: number;

    reservedSeats: number;

    confirmedSeats: number;

    status: LiveSessionStatus;

    roomName?: string;

    publishedAt?: Date;

    startedAt?: Date;

    endedAt?: Date;

    completionStatus: LiveSessionCompletionStatus;

    completionReason?: string;

    completionValidatedAt?: Date;

    completionReviewedBy?: Types.ObjectId;

    earningsReleasedAt?: Date;

    cancellationReason?: string;

    cancelledAt?: Date;

    cancelledBy?: Types.ObjectId;

    createdAt: Date;

    updatedAt: Date;
}

const liveSessionSchema = new Schema<LiveSessionDocument>(
    {
        teacherId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true,
        },

        categoryId: {
            type: Schema.Types.ObjectId,
            ref: "Category",
            required: true,
        },

        title: {
            type: String,
            required: true,
            trim: true,
            minlength: 3,
            maxlength: 150,
        },

        description: {
            type: String,
            required: true,
            trim: true,
            minlength: 10,
            maxlength: 5000,
        },

        thumbnailKey: {
            type: String,
            trim: true,
        },

        language: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 50,
        },

        objectives: {
            type: [String],
            default: [],
        },

        requirements: {
            type: [String],
            default: [],
        },

        price: {
            type: Number,
            required: true,
            min: LiveSessionPolicy.MIN_PRICE,
            validate: Number.isSafeInteger,
        },

        currency: {
            type: String,
            enum: ["INR"],
            required: true,
            default: "INR",
            immutable: true,
        },

        scheduledStartAt: {
            type: Date,
            required: true,
        },

        scheduledEndAt: {
            type: Date,
            required: true,
        },

        durationMinutes: {
            type: Number,
            required: true,
            min: 1,
            validate: Number.isSafeInteger,
        },

        maxParticipants: {
            type: Number,
            required: true,
            min: 1,
            max: LiveSessionPolicy.MAX_PARTICIPANTS,
            default: LiveSessionPolicy.MAX_PARTICIPANTS,
            validate: Number.isSafeInteger,
        },

        reservedSeats: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
            max: LiveSessionPolicy.MAX_PARTICIPANTS,
            validate: Number.isSafeInteger,
        },

        confirmedSeats: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
            max: LiveSessionPolicy.MAX_PARTICIPANTS,
            validate: Number.isSafeInteger,
        },

        status: {
            type: String,
            enum: Object.values(LiveSessionStatus),
            required: true,
            default: LiveSessionStatus.DRAFT,
        },

        roomName: {
            type: String,
            trim: true,
        },

        publishedAt: {
            type: Date,
        },

        startedAt: {
            type: Date,
        },

        endedAt: {
            type: Date,
        },

        completionStatus: {
            type: String,
            enum: Object.values(
                LiveSessionCompletionStatus,
            ),
            required: true,
            default:
                LiveSessionCompletionStatus.NOT_EVALUATED,
        },

        completionReason: {
            type: String,
            trim: true,
            maxlength: 1000,
        },

        completionValidatedAt: {
            type: Date,
        },

        completionReviewedBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
        },

        earningsReleasedAt: {
            type: Date,
        },

        cancellationReason: {
            type: String,
            trim: true,
            maxlength: 500,
        },

        cancelledAt: {
            type: Date,
        },

        cancelledBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
        },
    },
    {
        timestamps: true,
    },
);

// Validate cross-field invariants during document validation.
liveSessionSchema.pre("validate", function () {
    LiveSessionPolicy.validateSeatCounters(
        this.maxParticipants,
        this.reservedSeats,
        this.confirmedSeats,
    );

    const expectedEnd =
        LiveSessionPolicy.calculateScheduledEnd(
            this.scheduledStartAt,
            this.durationMinutes,
        );

    if (
        expectedEnd.getTime() !==
        this.scheduledEndAt.getTime()
    ) {
        this.invalidate(
            "scheduledEndAt",
            "Scheduled end does not match session duration",
        );
    }
});

// Teacher session management.
liveSessionSchema.index({
    teacherId: 1,
    scheduledStartAt: -1,
});

// Upcoming published sessions.
liveSessionSchema.index({
    status: 1,
    scheduledStartAt: 1,
});

// Category-based discovery.
liveSessionSchema.index({
    categoryId: 1,
    status: 1,
    scheduledStartAt: 1,
});

// Teacher scheduling conflict detection.
liveSessionSchema.index({
    teacherId: 1,
    status: 1,
    scheduledStartAt: 1,
    scheduledEndAt: 1,
});

// Admin completion review.
liveSessionSchema.index({
    status: 1,
    completionStatus: 1,
    endedAt: -1,
});

// Prevent duplicate classroom identities.
liveSessionSchema.index(
    {
        roomName: 1,
    },
    {
        unique: true,
        partialFilterExpression: {
            roomName: {
                $type: "string",
            },
        },
    },
);

export const LiveSessionModel =
    model<LiveSessionDocument>(
        "LiveSession",
        liveSessionSchema,
    );