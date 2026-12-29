import { SubscriptionPlan } from "../../../domain/entities/SubscriptionPlan";

import { ISubscriptionPlanRepository } from "../../../domain/repositories/subscriptionRepositories/ISubscriptionPlanRepository";

import { IGetSubscriptionPlansUseCase } from "../../interfaces/subscription/IGetSubscriptionPlansUseCase";

// ============================================
// GET SUBSCRIPTION PLANS USE CASE
// ============================================

export class GetSubscriptionPlansUseCase
  implements IGetSubscriptionPlansUseCase
{
  constructor(
    private readonly _subscriptionPlanRepository:
      ISubscriptionPlanRepository,
  ) {}

  async execute(
    includeInactive = false,
  ): Promise<SubscriptionPlan[]> {
    // Admin can retrieve all configured plans.

    if (includeInactive) {
      return this._subscriptionPlanRepository.findAll();
    }

    // Learners can retrieve only available plans.

    return this._subscriptionPlanRepository.findActive();
  }
}