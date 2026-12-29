import { Subscription } from "../../../domain/entities/Subscription";

import { SubscriptionBillingPeriod } from "../../../domain/entities/SubscriptionPlan";

// ============================================
// ADMIN SUBSCRIPTION LIST INPUT
// ============================================

export interface GetAdminSubscriptionsInput {
    page: number;

    limit: number;

    status?: string;
}

// ============================================
// ADMIN SUBSCRIPTION ITEM
// ============================================

export interface AdminSubscriptionItem
    extends Subscription {
    learnerName: string | null;

    learnerEmail: string | null;

    latestPlanName: string | null;

    billingPeriod:
    SubscriptionBillingPeriod | null;

    isPremium: boolean;
}

// ============================================
// ADMIN SUBSCRIPTION LIST RESULT
// ============================================

export interface AdminSubscriptionsResult {
    subscriptions: AdminSubscriptionItem[];

    pagination: {
        page: number;

        limit: number;

        total: number;

        totalPages: number;
    };
}

// ============================================
// GET ADMIN SUBSCRIPTIONS USE CASE
// ============================================

export interface IGetAdminSubscriptionsUseCase {
    execute(
        input: GetAdminSubscriptionsInput,
    ): Promise<AdminSubscriptionsResult>;
}