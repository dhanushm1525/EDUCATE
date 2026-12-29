export interface Subscription {
  subscriptionId?: string;

  userId: string;

  latestPlanId: string;

  // Start of the current uninterrupted
  // subscription period.
  startedAt: Date;

  // Learner retains premium access until this date.
  expiresAt: Date;

  // Most recent successful subscription payment.
  lastPaymentId: string;

  createdAt: Date;

  updatedAt: Date;
}