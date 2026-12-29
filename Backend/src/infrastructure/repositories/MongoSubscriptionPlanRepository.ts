import {
    SubscriptionPlan,
    SubscriptionBillingPeriod,
} from "../../domain/entities/SubscriptionPlan";

import { SubscriptionPolicy } from "../../domain/policies/SubscriptionPolicy";

import {
    ISubscriptionPlanRepository,
    SaveSubscriptionPlanInput,
} from "../../domain/repositories/subscriptionRepositories/ISubscriptionPlanRepository";

import {
    SubscriptionPlanDocument,
    SubscriptionPlanModel,
} from "../database/models/SubscriptionPlanModel";

// ============================================
// SUBSCRIPTION PLAN REPOSITORY
// ============================================

export class MongoSubscriptionPlanRepository
    implements ISubscriptionPlanRepository {
    // ============================================
    // FIND PLAN BY ID
    // ============================================

    async findById(
        planId: string,
    ): Promise<SubscriptionPlan | null> {
        const document =
            await SubscriptionPlanModel.findById(
                planId,
            ).exec();

        return document
            ? this.toDomain(document)
            : null;
    }

    // ============================================
    // FIND PLAN BY BILLING PERIOD
    // ============================================

    async findByBillingPeriod(
        billingPeriod: SubscriptionBillingPeriod,
    ): Promise<SubscriptionPlan | null> {
        const document =
            await SubscriptionPlanModel.findOne({
                billingPeriod,
            }).exec();

        return document
            ? this.toDomain(document)
            : null;
    }

    // ============================================
    // FIND ALL PLANS
    // ============================================

    async findAll(): Promise<SubscriptionPlan[]> {
        const documents =
            await SubscriptionPlanModel.find()
                .sort({
                    billingPeriod: 1,
                })
                .exec();

        return documents.map(
            (document) => this.toDomain(document),
        );
    }

    // ============================================
    // FIND ACTIVE PLANS
    // ============================================

    async findActive(): Promise<SubscriptionPlan[]> {
        const documents =
            await SubscriptionPlanModel.find({
                isActive: true,
            })
                .sort({
                    billingPeriod: 1,
                })
                .exec();

        return documents.map(
            (document) => this.toDomain(document),
        );
    }

    // ============================================
    // CREATE OR UPDATE SUBSCRIPTION PLAN
    // ============================================

    async save(
        input: SaveSubscriptionPlanInput,
    ): Promise<SubscriptionPlan> {
        const name = input.name.trim();

        // ============================================
        // VALIDATE INPUT
        // ============================================

        if (!name || name.length > 100) {
            throw new Error(
                "Invalid subscription plan name",
            );
        }

        if (
            !Object.values(
                SubscriptionBillingPeriod,
            ).includes(input.billingPeriod)
        ) {
            throw new Error(
                "Invalid subscription billing period",
            );
        }

        if (
            !SubscriptionPolicy.isValidPrice(
                input.price,
            )
        ) {
            throw new Error(
                "Invalid subscription plan price",
            );
        }

        if (typeof input.isActive !== "boolean") {
            throw new Error(
                "Invalid subscription plan availability",
            );
        }

        // ============================================
        // SAVE PLAN
        // ============================================

        const document =
            await SubscriptionPlanModel.findOneAndUpdate(
                {
                    billingPeriod: input.billingPeriod,
                },
                {
                    $set: {
                        name,

                        price: input.price,

                        isActive: input.isActive,
                    },

                    $setOnInsert: {
                        currency: "INR",
                    },
                },
                {
                    upsert: true,

                    returnDocument: "after",

                    runValidators: true,

                    setDefaultsOnInsert: true,
                },
            ).exec();

        if (!document) {
            throw new Error(
                "Failed to save subscription plan",
            );
        }

        return this.toDomain(document);
    }

    // ============================================
    // MAP DOCUMENT TO DOMAIN ENTITY
    // ============================================

    private toDomain(
        document: SubscriptionPlanDocument,
    ): SubscriptionPlan {
        return {
            planId: document._id.toString(),

            name: document.name,

            billingPeriod: document.billingPeriod,

            price: document.price,

            currency: document.currency,

            isActive: document.isActive,

            createdAt: document.createdAt,

            updatedAt: document.updatedAt,
        };
    }
}