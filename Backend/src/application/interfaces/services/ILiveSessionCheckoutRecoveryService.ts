import type { RazorpayOrder } from "./IPaymentGateway";

export interface RecoverLiveSessionCheckoutInput {
    checkoutIntentId: string;

    reason: string;

    razorpayOrder?: RazorpayOrder;
}

export interface ILiveSessionCheckoutRecoveryService {
    recover(
        input: RecoverLiveSessionCheckoutInput,
    ): Promise<void>;
}