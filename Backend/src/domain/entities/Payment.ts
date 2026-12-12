import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";

export enum PaymentStatus {
    CREATED = "created",
    PROCESSING = "processing",
    PAID = "paid",
    FAILED = "failed",
    REFUNDED = "refunded",
}

// ============================================
// COMMON PAYMENT PROPERTIES
// ============================================

export interface BasePayment {
    paymentId?: string;

    userId: string;

    sourceId: string;

    razorpayOrderId: string;
    razorpayPaymentId?: string;

    // Pricing snapshot in paise.
    originalAmount?: number;
    discountAmount?: number;

    amount: number;
    currency: string;

    status: PaymentStatus;

    failureReason?: string;
    paidAt?: Date;

    createdAt: Date;
    updatedAt: Date;
}

// ============================================
// COURSE PAYMENT
// ============================================

export interface CoursePayment extends BasePayment {
    sourceType: RevenueSourceType.COURSE;

    courseId: string;

    couponId?: string;
    couponCode?: string;
    couponRedemptionId?: string;

    liveSessionId?: never;
    bookingId?: never;
    reservationAttemptId?: never;
}

// ============================================
// LIVE SESSION PAYMENT
// ============================================

export interface LiveSessionPayment extends BasePayment {
    sourceType: RevenueSourceType.LIVE_CLASS;

    liveSessionId: string;
    bookingId: string;
    reservationAttemptId: string;

    courseId?: never;

    couponId?: never;
    couponCode?: never;
    couponRedemptionId?: never;
}

// ============================================
// GENERALIZED PAYMENT ENTITY
// ============================================

export type Payment =
    | CoursePayment
    | LiveSessionPayment;