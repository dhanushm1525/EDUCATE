// ============================================
// CREATE SUBSCRIPTION ORDER INPUT
// ============================================

export interface CreateSubscriptionOrderInput {
  userId: string;

  planId: string;

  expectedAmount: number;
}

// ============================================
// SUBSCRIPTION CHECKOUT ORDER
// ============================================

export interface CreateSubscriptionOrderResult {
  paymentId: string;

  planId: string;

  razorpayOrderId: string;

  amount: number;

  currency: string;

  keyId: string;
}

// ============================================
// CREATE SUBSCRIPTION ORDER USE CASE
// ============================================

export interface ICreateSubscriptionOrderUseCase {
  execute(
    input: CreateSubscriptionOrderInput,
  ): Promise<CreateSubscriptionOrderResult>;
}