import { RefundStatus } from "../../shared/enums/RefundStatus";

import { RefundDestination } from "../../shared/enums/RefundDestination";

// ============================================
// REFUND ENTITY
// ============================================

export interface Refund {
    refundId?: string;

    paymentId: string;

    userId: string;

    // Unique internal refund request identity.
    requestId: string;

    // Refund destination.
    // Missing destination represents a legacy Razorpay refund.
    destination?: RefundDestination;

    // External payment gateway refund reference.
    razorpayRefundId?: string;

    // Internal learner wallet transaction reference.
    walletTransactionId?: string;

    // Monetary values are stored in paise.
    amount: number;

    currency: "INR";

    reason: string;

    status: RefundStatus;

    requestedBy: string;

    requestedAt: Date;

    processedAt?: Date;

    failureReason?: string;

    createdAt: Date;

    updatedAt: Date;
}