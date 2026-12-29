import { SubscriptionPlan } from "../../../domain/entities/SubscriptionPlan";

// ============================================
// SAVE SUBSCRIPTION PLAN INPUT
// ============================================

export interface SaveSubscriptionPlanInput {
  billingPeriod: string;

  // Price stored in paise.

  price: number;

  isActive: boolean;
}

// ============================================
// SAVE SUBSCRIPTION PLAN USE CASE
// ============================================

export interface ISaveSubscriptionPlanUseCase {
  execute(
    input: SaveSubscriptionPlanInput,
  ): Promise<SubscriptionPlan>;
}