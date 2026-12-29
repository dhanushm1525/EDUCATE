import { Subscription } from "../../entities/Subscription";

// ============================================
// SUBSCRIPTION STATUS FILTER
// ============================================

export type SubscriptionStatusFilter =
  | "active"
  | "expired";

// ============================================
// SUBSCRIPTION LIST QUERY
// ============================================

export interface SubscriptionListQuery {
  page: number;

  limit: number;

  status?: SubscriptionStatusFilter;

  // Consistent timestamp for status filtering.

  now: Date;
}

// ============================================
// SUBSCRIPTION LIST RESULT
// ============================================

export interface SubscriptionListResult {
  subscriptions: Subscription[];

  total: number;
}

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

  findAll(
    query: SubscriptionListQuery,
  ): Promise<SubscriptionListResult>;
}