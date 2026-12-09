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

    // ============================================
    // PRICING SNAPSHOT - ALL AMOUNTS IN PAISE
    // ============================================

    originalAmount?: number;

    discountAmount?: number;

    amount: number;

    currency: string;

    // ============================================
    // COUPON INFORMATION
    // ============================================

    couponId?: string;

    couponCode?: string;

    couponRedemptionId?: string;

    // ============================================
    // PAYMENT STATUS
    // ============================================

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

// ============================================
// CREATE PAYMENT ORDER
// ============================================

export interface CreatePaymentOrderInput {
    couponCode?: string;
}

export interface CreatePaymentOrderResult {
    payment: PaymentRecord;

    razorpayOrderId: string;

    razorpayKeyId: string;

    amount: number;

    currency: string;
}

export interface CreatePaymentOrderResponse {
    success: boolean;

    message: string;

    data: CreatePaymentOrderResult;
}

// ============================================
// VERIFY PAYMENT
// ============================================

export interface VerifyPaymentInput {
    razorpayOrderId: string;

    razorpayPaymentId: string;

    razorpaySignature: string;
}

export interface VerifyPaymentResult {
    payment: PaymentRecord;

    enrollment: PaymentEnrollment;

    alreadyCompleted: boolean;
}

export interface VerifyPaymentResponse {
    success: boolean;

    message: string;

    data: VerifyPaymentResult;
}