import { ConfirmLiveSessionPaymentResult } from "../services/ILiveSessionPaymentConfirmationTransaction";

export interface VerifyLiveSessionPaymentInput {

    bookingId: string;

    userId: string;

    razorpayOrderId: string;

    razorpayPaymentId: string;

    razorpaySignature: string;
}

export interface IVerifyLiveSessionPaymentUseCase {

    execute(
        input: VerifyLiveSessionPaymentInput,
    ): Promise<ConfirmLiveSessionPaymentResult>;
}