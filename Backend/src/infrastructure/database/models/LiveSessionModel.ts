import {
  Document,
  Schema,
  model,
  Types,
} from "mongoose";

import { LiveSessionStatus } from "../../../shared/enums/LiveSessionStatus";

import { LiveSessionCompletionStatus } from "../../../shared/enums/LiveSessionCompletionStatus";

import { LiveSessionPolicy } from "../../../domain/policies/LiveSessionPolicy";

// ============================================
// LIVE SESSION DOCUMENT
// ============================================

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

  // ============================================
  // COMPLETION VALIDATION
  // ============================================

  completionStatus: LiveSessionCompletionStatus;

  completionReason?: string;

  completionValidatedAt?: Date;

  // ============================================
  // TEACHER EARNINGS RELEASE REQUEST
  // ============================================

  earningsReleaseRequestReason?: string;

  earningsReleaseRequestedAt?: Date;

  completionReviewedBy?: Types.ObjectId;

  completionReviewedAt?: Date;

  completionReviewReason?: string;

  // ============================================
  // FINANCIAL SETTLEMENT
  // ============================================

  earningsReleasedAt?: Date;

  // ============================================
  // SETTLEMENT RETRY METADATA
  // ============================================

  settlementRetryCount: number;

  settlementRetryAfter?: Date;

  settlementLastAttemptAt?: Date;

  settlementLastError?: string;

  settlementRetryClaimId?: string;

  // ============================================
  // CANCELLATION
  // ============================================

  cancellationReason?: string;

  cancelledAt?: Date;

  cancelledBy?: Types.ObjectId;

  createdAt: Date;

  updatedAt: Date;
}

// ============================================
// LIVE SESSION SCHEMA
// ============================================

const liveSessionSchema =
  new Schema<LiveSessionDocument>(
    {
      // ============================================
      // SESSION OWNERSHIP
      // ============================================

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

      // ============================================
      // SESSION INFORMATION
      // ============================================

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

      // ============================================
      // SESSION PRICING
      // ============================================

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

      // ============================================
      // SESSION SCHEDULING
      // ============================================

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

      // ============================================
      // SESSION CAPACITY
      // ============================================

      maxParticipants: {
        type: Number,

        required: true,

        min: 1,

        max: LiveSessionPolicy.MAX_PARTICIPANTS,

        default:
          LiveSessionPolicy.MAX_PARTICIPANTS,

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

      // ============================================
      // SESSION LIFECYCLE
      // ============================================

      status: {
        type: String,

        enum: Object.values(
          LiveSessionStatus,
        ),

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

      // ============================================
      // COMPLETION VALIDATION
      // ============================================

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

      // ============================================
      // TEACHER EARNINGS RELEASE REQUEST
      // ============================================

      earningsReleaseRequestReason: {
        type: String,
        trim: true,
        minlength: 10,
        maxlength: 1000,
      },

      earningsReleaseRequestedAt: {
        type: Date,
      },

      completionReviewedBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
      },

      completionReviewedAt: {
        type: Date,
      },

      completionReviewReason: {
        type: String,
        trim: true,
        minlength: 1,
        maxlength: 1000,
      },

      // ============================================
      // FINANCIAL SETTLEMENT
      // ============================================

      earningsReleasedAt: {
        type: Date,
      },

      // ============================================
      // SETTLEMENT RETRY METADATA
      // ============================================

      settlementRetryCount: {
        type: Number,

        required: true,

        default: 0,

        min: 0,

        validate: Number.isSafeInteger,
      },

      settlementRetryAfter: {
        type: Date,
      },

      settlementLastAttemptAt: {
        type: Date,
      },

      settlementLastError: {
        type: String,

        trim: true,

        maxlength: 1000,
      },

      settlementRetryClaimId: {
        type: String,

        trim: true,

        maxlength: 100,
      },

      // ============================================
      // CANCELLATION
      // ============================================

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

// ============================================
// VALIDATE CROSS-FIELD INVARIANTS
// ============================================

liveSessionSchema.pre(
  "validate",

  function () {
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
  },
);

// ============================================
// TEACHER SESSION MANAGEMENT INDEX
// ============================================

liveSessionSchema.index({
  teacherId: 1,

  scheduledStartAt: -1,
});

// ============================================
// UPCOMING PUBLISHED SESSIONS INDEX
// ============================================

liveSessionSchema.index({
  status: 1,

  scheduledStartAt: 1,
});

// ============================================
// CATEGORY-BASED DISCOVERY INDEX
// ============================================

liveSessionSchema.index({
  categoryId: 1,

  status: 1,

  scheduledStartAt: 1,
});

// ============================================
// TEACHER SCHEDULING CONFLICT INDEX
// ============================================

liveSessionSchema.index({
  teacherId: 1,

  status: 1,

  scheduledStartAt: 1,

  scheduledEndAt: 1,
});

// ============================================
// ADMIN COMPLETION REVIEW INDEX
// ============================================

liveSessionSchema.index({
  status: 1,

  completionStatus: 1,

  endedAt: -1,
});

// ============================================
// SETTLEMENT RETRY INDEX
// ============================================

liveSessionSchema.index({
  status: 1,

  completionStatus: 1,

  earningsReleasedAt: 1,

  settlementRetryAfter: 1,

  _id: 1,
});

// ============================================
// PREVENT DUPLICATE CLASSROOM IDENTITIES
// ============================================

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

// ============================================
// EXPORT LIVE SESSION MODEL
// ============================================

export const LiveSessionModel =
  model<LiveSessionDocument>(
    "LiveSession",

    liveSessionSchema,
  );