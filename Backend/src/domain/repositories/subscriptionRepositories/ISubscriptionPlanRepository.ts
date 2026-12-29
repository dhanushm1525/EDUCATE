import {
    SubscriptionPlan,
    SubscriptionBillingPeriod,
} from "../../entities/SubscriptionPlan";

// ============================================
// SUBSCRIPTION PLAN INPUT
// ============================================

export interface SaveSubscriptionPlanInput {
    name: string;

    billingPeriod: SubscriptionBillingPeriod;

    price: number;

    isActive: boolean;
}

// ============================================
// SUBSCRIPTION PLAN REPOSITORY
// ============================================

export interface ISubscriptionPlanRepository {
    findById(
        planId: string,
    ): Promise<SubscriptionPlan | null>;

    findByBillingPeriod(
        billingPeriod: SubscriptionBillingPeriod,
    ): Promise<SubscriptionPlan | null>;

    findAll(): Promise<SubscriptionPlan[]>;

    findActive(): Promise<SubscriptionPlan[]>;

    save(
        input: SaveSubscriptionPlanInput,
    ): Promise<SubscriptionPlan>;
}