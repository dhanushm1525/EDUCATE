import {
    IGetMySubscriptionUseCase,
    MySubscriptionResult,
} from "../../interfaces/subscription/IGetMySubscriptionUseCase";

import { ISubscriptionRepository } from "../../../domain/repositories/subscriptionRepositories/ISubscriptionRepository";

import { SubscriptionPolicy } from "../../../domain/policies/SubscriptionPolicy";

// ============================================
// GET MY SUBSCRIPTION USE CASE
// ============================================

export class GetMySubscriptionUseCase
    implements IGetMySubscriptionUseCase {
    constructor(
        private readonly _subscriptionRepository:
            ISubscriptionRepository,
    ) { }

    async execute(
        userId: string,
    ): Promise<MySubscriptionResult> {
        // ============================================
        // RETRIEVE EXISTING SUBSCRIPTION
        // ============================================

        const subscription =
            await this._subscriptionRepository.findByUserId(
                userId,
            );

        // ============================================
        // CHECK PREMIUM ACCESS
        // ============================================

        const isPremium =
            SubscriptionPolicy.isActive(subscription);

        // ============================================
        // RETURN SUBSCRIPTION ENTITLEMENT
        // ============================================

        return {
            subscription,

            isPremium,

            dailyAiQuestionLimit: isPremium
                ? null
                : SubscriptionPolicy.FREE_DAILY_AI_QUESTION_LIMIT,
        };
    }
}