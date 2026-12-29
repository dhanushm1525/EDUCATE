import { SubscriptionPlanModel } from "./models/SubscriptionPlanModel";

import { SubscriptionModel } from "./models/SubscriptionModel";

import { logger } from "../services/logger";

// ============================================
// DATABASE INDEX INTERFACE
// ============================================

interface DatabaseIndex {
    key: Record<string, unknown>;

    unique?: boolean;

    sparse?: boolean;

    partialFilterExpression?: unknown;

    expireAfterSeconds?: number;
}

// ============================================
// VERIFY REQUIRED INDEX
// ============================================

function verifyIndex(
    collectionName: string,

    indexes: DatabaseIndex[],

    requiredKey: Record<string, number>,

    unique: boolean,
): void {
    const matchingIndex = indexes.find((index) => {
        const sameKey =
            JSON.stringify(Object.entries(index.key)) ===
            JSON.stringify(Object.entries(requiredKey));

        return (
            sameKey &&
            (index.unique === true) === unique &&
            index.sparse !== true &&
            index.partialFilterExpression === undefined &&
            index.expireAfterSeconds === undefined
        );
    });

    if (!matchingIndex) {
        throw new Error(
            `Required subscription index missing or invalid in ${collectionName}: ${JSON.stringify(requiredKey)}`,
        );
    }
}

// ============================================
// INITIALIZE SUBSCRIPTION INDEXES
// ============================================

export async function initializeSubscriptionIndexes(): Promise<void> {
    logger.info(
        "Initializing subscription database indexes",
    );

    // ============================================
    // CREATE DECLARED INDEXES
    // ============================================

    await SubscriptionPlanModel.createIndexes();

    await SubscriptionModel.createIndexes();

    // ============================================
    // RETRIEVE DATABASE INDEXES
    // ============================================

    const planIndexes =
        await SubscriptionPlanModel.listIndexes();

    const subscriptionIndexes =
        await SubscriptionModel.listIndexes();

    // ============================================
    // VERIFY UNIQUE BILLING PERIOD INDEX
    // ============================================

    verifyIndex(
        SubscriptionPlanModel.collection.name,

        planIndexes,

        {
            billingPeriod: 1,
        },

        true,
    );

    // ============================================
    // VERIFY UNIQUE SUBSCRIPTION OWNER INDEX
    // ============================================

    verifyIndex(
        SubscriptionModel.collection.name,

        subscriptionIndexes,

        {
            userId: 1,
        },

        true,
    );

    // ============================================
    // VERIFY SUBSCRIPTION EXPIRY QUERY INDEX
    // ============================================

    verifyIndex(
        SubscriptionModel.collection.name,

        subscriptionIndexes,

        {
            expiresAt: 1,
        },

        false,
    );

    logger.info(
        "Subscription database indexes verified successfully",
    );
}