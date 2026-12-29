export enum SubscriptionBillingPeriod {
  MONTHLY = "monthly",
  YEARLY = "yearly",
}

export interface SubscriptionPlan {
  planId?: string;

  name: string;

  billingPeriod: SubscriptionBillingPeriod;

  // Price stored as an integer in paise.
  price: number;

  currency: "INR";

  isActive: boolean;

  createdAt: Date;

  updatedAt: Date;
}