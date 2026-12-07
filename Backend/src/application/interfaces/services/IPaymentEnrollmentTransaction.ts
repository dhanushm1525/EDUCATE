import { Payment } from "../../../domain/entities/Payment";
import { Enrollment } from "../../../domain/entities/Enrollment";

export interface CompletePaidEnrollmentInput {
  paymentRecordId: string;
  razorpayPaymentId: string;
  userId: string;
  courseId: string;
}

export interface CompletePaidEnrollmentResult {
  payment: Payment;
  enrollment: Enrollment;
  alreadyCompleted: boolean;
}

export interface IPaymentEnrollmentTransaction {
  complete(
    input: CompletePaidEnrollmentInput,
  ): Promise<CompletePaidEnrollmentResult>;
}
