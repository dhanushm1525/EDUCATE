import {
  Document,
  Schema,
  model,
  Types,
} from "mongoose";

// ============================================
// SUBSCRIPTION DOCUMENT
// ============================================

export interface SubscriptionDocument extends Document {
  userId: Types.ObjectId;

  latestPlanId: Types.ObjectId;

  startedAt: Date;

  expiresAt: Date;

  lastPaymentId: Types.ObjectId;

  createdAt: Date;

  updatedAt: Date;
}

// ============================================
// SUBSCRIPTION SCHEMA
// ============================================

const subscriptionSchema =
  new Schema<SubscriptionDocument>(
    {
      userId: {
        type: Schema.Types.ObjectId,

        ref: "User",

        required: true,

        immutable: true,
      },

      latestPlanId: {
        type: Schema.Types.ObjectId,

        ref: "SubscriptionPlan",

        required: true,
      },

      startedAt: {
        type: Date,

        required: true,
      },

      expiresAt: {
        type: Date,

        required: true,
      },

      lastPaymentId: {
        type: Schema.Types.ObjectId,

        ref: "Payment",

        required: true,
      },
    },
    {
      timestamps: true,
    },
  );

// ============================================
// VALIDATE SUBSCRIPTION PERIOD
// ============================================

subscriptionSchema.pre("validate", function () {
  if (
    !(this.startedAt instanceof Date) ||
    !Number.isFinite(this.startedAt.getTime())
  ) {
    this.invalidate(
      "startedAt",

      "Invalid subscription start date",
    );

    return;
  }

  if (
    !(this.expiresAt instanceof Date) ||
    !Number.isFinite(this.expiresAt.getTime())
  ) {
    this.invalidate(
      "expiresAt",

      "Invalid subscription expiry date",
    );

    return;
  }

  if (
    this.expiresAt.getTime() <=
    this.startedAt.getTime()
  ) {
    this.invalidate(
      "expiresAt",

      "Subscription expiry must be after the start date",
    );
  }
});

// ============================================
// SUBSCRIPTION INDEXES
// ============================================

// One subscription per learner.

subscriptionSchema.index(
  {
    userId: 1,
  },
  {
    unique: true,

    name: "subscription_user_unique",
  },
);

// Support active and expired subscription queries.

subscriptionSchema.index(
  {
    expiresAt: 1,
  },
  {
    name: "subscription_expiry",
  },
);

// ============================================
// EXPORT SUBSCRIPTION MODEL
// ============================================

export const SubscriptionModel =
  model<SubscriptionDocument>(
    "Subscription",

    subscriptionSchema,
  );