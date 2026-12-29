import { SubscriptionPurchaseResult } from "../services/ISubscriptionPurchaseTransaction";

// ============================================
// VERIFY SUBSCRIPTION PAYMENT INPUT
// ============================================

export interface VerifySubscriptionPaymentInput {
  razorpayOrderId: string;

  razorpayPaymentId: string;

  razorpaySignature: string;
}

// ============================================
// VERIFY SUBSCRIPTION PAYMENT USE CASE
// ============================================

export interface IVerifySubscriptionPaymentUseCase {
  execute(
    userId: string,

    input: VerifySubscriptionPaymentInput,
  ): Promise<SubscriptionPurchaseResult>;
}