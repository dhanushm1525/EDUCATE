import { RefundStatus } from "../../shared/enums/RefundStatus";

export interface Refund {
    refundId?: string;

    paymentId: string;
    userId: string;

    // Unique internal refund request identity.
    requestId: string;

    razorpayRefundId?: string;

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