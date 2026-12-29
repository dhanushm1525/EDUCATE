import { SubscriptionPlan } from "../../../domain/entities/SubscriptionPlan";

// ============================================
// GET SUBSCRIPTION PLANS USE CASE
// ============================================

export interface IGetSubscriptionPlansUseCase {
  execute(
    includeInactive?: boolean,
  ): Promise<SubscriptionPlan[]>;
}