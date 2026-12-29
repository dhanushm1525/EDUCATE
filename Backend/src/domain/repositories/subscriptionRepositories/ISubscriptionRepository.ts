import { Subscription } from "../../entities/Subscription";

// ============================================
// SUBSCRIPTION REPOSITORY
// ============================================

export interface ISubscriptionRepository {
  findById(
    subscriptionId: string,
  ): Promise<Subscription | null>;

  findByUserId(
    userId: string,
  ): Promise<Subscription | null>;
}