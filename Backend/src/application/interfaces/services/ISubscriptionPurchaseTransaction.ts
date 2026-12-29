import { Subscription } from "../../../domain/entities/Subscription";

import { SubscriptionPayment } from "../../../domain/entities/Payment";

import { RazorpayPayment } from "./IPaymentGateway";

// ============================================
// CONFIRM RAZORPAY SUBSCRIPTION PURCHASE INPUT
// ============================================

export interface ConfirmSubscriptionPaymentInput {
    // Internal payment record ID.

    paymentRecordId: string;

    userId: string;

    // Trusted payment details obtained through
    // gateway verification or a verified webhook.

    capturedPayment: RazorpayPayment;
}

// ============================================
// WALLET SUBSCRIPTION PURCHASE INPUT
// ============================================

export interface WalletSubscriptionPurchaseInput {
    userId: string;

    planId: string;

    // Unique request identity.

    requestId: string;

    // Amount displayed to the learner in paise.

    expectedAmount: number;
}

// ============================================
// SUBSCRIPTION PURCHASE RESULT
// ============================================

export interface SubscriptionPurchaseResult {
    payment: SubscriptionPayment;

    subscription: Subscription;

    alreadyCompleted: boolean;
}

// ============================================
// SUBSCRIPTION PURCHASE TRANSACTION
// ============================================

export interface ISubscriptionPurchaseTransaction {
    confirmRazorpay(
        input: ConfirmSubscriptionPaymentInput,
    ): Promise<SubscriptionPurchaseResult>;

    purchaseWithWallet(
        input: WalletSubscriptionPurchaseInput,
    ): Promise<SubscriptionPurchaseResult>;
}