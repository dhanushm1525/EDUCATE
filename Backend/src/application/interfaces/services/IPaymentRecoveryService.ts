import { PaymentOrderFailureStage } from "../../../shared/enums/PaymentOrderFailureStage";

export interface RecoverPaymentOrderInput {
    userId: string;
    courseId: string;

    redemptionId?: string;

    receipt?: string;

    razorpayOrderId?: string;

    stage: PaymentOrderFailureStage;
}

export interface IPaymentRecoveryService {
    recover(
        input: RecoverPaymentOrderInput,
    ): Promise<void>;
}