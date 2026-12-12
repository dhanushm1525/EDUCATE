import type { RazorpayOrder } from "./IPaymentGateway";

export interface FailExpiredCheckoutInput {
    checkoutIntentId: string;
}

export interface MarkCheckoutForReconciliationInput {
    checkoutIntentId: string;

    reason: string;

    razorpayOrder?: RazorpayOrder;
}

export interface CheckoutRecoveryResult {
    changed: boolean;
}

export interface ILiveSessionCheckoutRecoveryTransaction {

    failExpiredClaim(
        input: FailExpiredCheckoutInput,
    ): Promise<CheckoutRecoveryResult>;

    markForReconciliation(
        input: MarkCheckoutForReconciliationInput,
    ): Promise<CheckoutRecoveryResult>;
}