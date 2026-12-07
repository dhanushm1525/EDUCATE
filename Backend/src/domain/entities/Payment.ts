
export enum PaymentStatus {
  CREATED = "created",
  PROCESSING = "processing",
  PAID = "paid",
  FAILED = "failed",
  REFUNDED = "refunded",
}

export interface Payment {
  paymentId?: string;

  userId: string;
  courseId: string;

  razorpayOrderId: string;
  razorpayPaymentId?: string;

  amount: number;
  currency: string;

  status: PaymentStatus;

  failureReason?: string;
  paidAt?: Date;

  createdAt: Date;
  updatedAt: Date;
}
