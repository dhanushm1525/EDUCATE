import { Document, Schema, model } from "mongoose";

import { SubscriptionBillingPeriod } from "../../../domain/entities/SubscriptionPlan";

import { SubscriptionPolicy } from "../../../domain/policies/SubscriptionPolicy";

// ============================================
// SUBSCRIPTION PLAN DOCUMENT
// ============================================

export interface SubscriptionPlanDocument extends Document {
    name: string;

    billingPeriod: SubscriptionBillingPeriod;

    price: number;

    currency: "INR";

    isActive: boolean;

    createdAt: Date;

    updatedAt: Date;
}

// ============================================
// SUBSCRIPTION PLAN SCHEMA
// ============================================

const subscriptionPlanSchema =
    new Schema<SubscriptionPlanDocument>(
        {
            name: {
                type: String,

                required: true,

                trim: true,

                maxlength: 100,
            },

            billingPeriod: {
                type: String,

                enum: Object.values(
                    SubscriptionBillingPeriod,
                ),

                required: true,

                immutable: true,
            },

            // Price stored in paise.

            price: {
                type: Number,

                required: true,

                min: 1,

                validate: {
                    validator: SubscriptionPolicy.isValidPrice,

                    message:
                        "Subscription price must be a positive integer",
                },
            },

            currency: {
                type: String,

                enum: ["INR"],

                required: true,

                default: "INR",

                immutable: true,
            },

            isActive: {
                type: Boolean,

                required: true,

                default: false,
            },
        },
        {
            timestamps: true,
        },
    );

// ============================================
// SUBSCRIPTION PLAN INDEXES
// ============================================

subscriptionPlanSchema.index(
    {
        billingPeriod: 1,
    },
    {
        unique: true,

        name: "subscription_plan_billing_period_unique",
    },
);

// ============================================
// EXPORT SUBSCRIPTION PLAN MODEL
// ============================================

export const SubscriptionPlanModel =
    model<SubscriptionPlanDocument>(
        "SubscriptionPlan",

        subscriptionPlanSchema,
    );