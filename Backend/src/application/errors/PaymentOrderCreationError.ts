import { PaymentOrderFailureStage } from "../../shared/enums/PaymentOrderFailureStage";

export class PaymentOrderCreationError extends Error {
    constructor(
        public readonly stage: PaymentOrderFailureStage,

        public readonly originalError: unknown,

        public readonly receipt: string,

        public readonly razorpayOrderId?: string,
    ) {
        super(
            originalError instanceof Error
                ? originalError.message
                : "Payment order creation failed",
        );

        this.name = "PaymentOrderCreationError";
    }
}