
import { CompletePaidEnrollmentResult } from "../services/IPaidEnrollmentTransaction";

export interface VerifyPaymentInput {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

export interface IVerifyPaymentUseCase {
  execute(
    userId: string,
    input: VerifyPaymentInput,
  ): Promise<CompletePaidEnrollmentResult>;
}
