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

    // Pricing snapshot (paise)
    originalAmount?: number;
    discountAmount?: number;
    amount: number;
    currency: string;

    // Coupon details
    couponId?: string;
    couponCode?: string;
    couponRedemptionId?: string;

    status: PaymentStatus;

    failureReason?: string;
    paidAt?: Date;

    createdAt: Date;
    updatedAt: Date;
}