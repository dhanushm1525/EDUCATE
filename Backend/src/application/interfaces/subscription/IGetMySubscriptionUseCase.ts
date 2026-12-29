import { Subscription } from "../../../domain/entities/Subscription";

// ============================================
// LEARNER SUBSCRIPTION RESULT
// ============================================

export interface MySubscriptionResult {
  subscription: Subscription | null;

  isPremium: boolean;

  // Null represents unlimited AI questions.

  dailyAiQuestionLimit: number | null;
}

// ============================================
// GET MY SUBSCRIPTION USE CASE
// ============================================

export interface IGetMySubscriptionUseCase {
  execute(
    userId: string,
  ): Promise<MySubscriptionResult>;
}