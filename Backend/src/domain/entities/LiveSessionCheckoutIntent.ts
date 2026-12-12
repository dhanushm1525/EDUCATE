import { LiveSessionCheckoutIntentStatus } from "../../shared/enums/LiveSessionCheckoutIntentStatus";

export interface LiveSessionCheckoutIntent {
    checkoutIntentId?: string;

    // ============================================
    // CHECKOUT IDENTITY
    // ============================================

    bookingId: string;

    liveSessionId: string;

    userId: string;

    reservationAttemptId: string;

    // ============================================
    // PRICING SNAPSHOT
    // ============================================

    amount: number;

    currency: "INR";

    reservationExpiresAt: Date;

    // ============================================
    // GATEWAY IDENTITY
    // ============================================

    receipt: string;

    razorpayOrderId?: string;

    paymentId?: string;

    // ============================================
    // CHECKOUT LIFECYCLE
    // ============================================

    status: LiveSessionCheckoutIntentStatus;

    gatewayRequestStartedAt?: Date;

    orderCreatedAt?: Date;

    completedAt?: Date;

    failedAt?: Date;

    reconciliationRequiredAt?: Date;

    failureReason?: string;

    // ============================================
    // AUDIT INFORMATION
    // ============================================

    createdAt: Date;

    updatedAt: Date;
}