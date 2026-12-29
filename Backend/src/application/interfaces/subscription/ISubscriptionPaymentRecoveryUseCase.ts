import { PaymentStatus } from "../../../domain/entities/Payment";

import { SubscriptionBillingPeriod } from "../../../domain/entities/SubscriptionPlan";

import { PaymentMethod } from "../../../shared/enums/PaymentMethod";

// ============================================
// SUBSCRIPTION PAYMENT HISTORY ITEM
// ============================================

export interface SubscriptionPaymentHistoryItem {
  paymentId: string;

  planId: string;

  billingPeriod: SubscriptionBillingPeriod;

  paymentMethod: PaymentMethod;

  amount: number;

  currency: string;

  status: PaymentStatus;

  requiresRefundReconciliation: boolean;

  paidAt?: Date;

  createdAt: Date;
}

// ============================================
// SUBSCRIPTION PAYMENT HISTORY RESULT
// ============================================

export interface SubscriptionPaymentHistoryResult {
  payments: SubscriptionPaymentHistoryItem[];

  pagination: {
    page: number;

    limit: number;

    total: number;

    totalPages: number;
  };
}

// ============================================
// SUBSCRIPTION PAYMENT RECOVERY RESULT
// ============================================

export interface RefreshSubscriptionPaymentResult {
  paymentId: string;

  status:
    | "paid"
    | "pending"
    | "cancelled"
    | "refunded"
    | "unresolved";

  recovered: boolean;
}
// ============================================
// SUBSCRIPTION PAYMENT RECOVERY USE CASE
// ============================================

export interface ISubscriptionPaymentRecoveryUseCase {
  list(
    userId: string,

    page: number,

    limit: number,
  ): Promise<SubscriptionPaymentHistoryResult>;

  refresh(
    userId: string,

    paymentId: string,
  ): Promise<RefreshSubscriptionPaymentResult>;

  cancel(
    userId: string,

    paymentId: string,
  ): Promise<RefreshSubscriptionPaymentResult>;
}