import {
  SubscriptionPlan,
  SubscriptionBillingPeriod,
} from "../../../domain/entities/SubscriptionPlan";

import { SubscriptionPolicy } from "../../../domain/policies/SubscriptionPolicy";

import { ISubscriptionPlanRepository } from "../../../domain/repositories/subscriptionRepositories/ISubscriptionPlanRepository";

import {
  ISaveSubscriptionPlanUseCase,
  SaveSubscriptionPlanInput,
} from "../../interfaces/subscription/ISaveSubscriptionPlanUseCase";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

// ============================================
// SAVE SUBSCRIPTION PLAN USE CASE
// ============================================

export class SaveSubscriptionPlanUseCase
  implements ISaveSubscriptionPlanUseCase
{
  constructor(
    private readonly _subscriptionPlanRepository:
      ISubscriptionPlanRepository,
  ) {}

  async execute(
    input: SaveSubscriptionPlanInput,
  ): Promise<SubscriptionPlan> {
    // ============================================
    // VALIDATE BILLING PERIOD
    // ============================================

    const billingPeriod = input.billingPeriod;

    if (
      billingPeriod !== SubscriptionBillingPeriod.MONTHLY &&
      billingPeriod !== SubscriptionBillingPeriod.YEARLY
    ) {
      throw new AppError(
        "Invalid subscription billing period",

        HttpStatusCode.BAD_REQUEST,
      );
    }

    // ============================================
    // VALIDATE PRICE
    // ============================================

    if (
      !SubscriptionPolicy.isValidPrice(
        input.price,
      )
    ) {
      throw new AppError(
        "Subscription price must be a positive integer in paise",

        HttpStatusCode.BAD_REQUEST,
      );
    }

    // ============================================
    // VALIDATE PLAN AVAILABILITY
    // ============================================

    if (typeof input.isActive !== "boolean") {
      throw new AppError(
        "Subscription plan availability must be a boolean",

        HttpStatusCode.BAD_REQUEST,
      );
    }

    // ============================================
    // RESOLVE STANDARD PLAN NAME
    // ============================================

    const name =
      billingPeriod === SubscriptionBillingPeriod.MONTHLY
        ? "Monthly Premium"
        : "Yearly Premium";

    // ============================================
    // CREATE OR UPDATE PLAN
    // ============================================

    return this._subscriptionPlanRepository.save({
      name,

      billingPeriod,

      price: input.price,

      isActive: input.isActive,
    });
  }
}