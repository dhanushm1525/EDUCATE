
export type PaymentStatus =
  | "created"
  | "processing"
  | "paid"
  | "failed"
  | "refunded";

export type EnrollmentStatus =
  | "active"
  | "pending"
  | "cancelled";

export interface PaymentRecord {
  paymentId?: string;
  userId: string;
  courseId: string;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  failureReason?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentEnrollment {
  enrollmentId?: string;
  userId: string;
  courseId: string;
  status: EnrollmentStatus;
  enrolledAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePaymentOrderResult {
  payment: PaymentRecord;
  razorpayOrderId: string;
  razorpayKeyId: string;
  amount: number;
  currency: string;
}

export interface VerifyPaymentResult {
  payment: PaymentRecord;
  enrollment: PaymentEnrollment;
  alreadyCompleted: boolean;
}

export interface CreatePaymentOrderResponse {
  success: boolean;
  message: string;
  data: CreatePaymentOrderResult;
}

export interface VerifyPaymentResponse {
  success: boolean;
  message: string;
  data: VerifyPaymentResult;
}

export interface VerifyPaymentInput {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}
