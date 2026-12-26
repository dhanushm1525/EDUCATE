// ============================================
// REFUND STATUS
// ============================================

export type RefundStatus =
    | "requested"
    | "processing"
    | "processed"
    | "failed";

// ============================================
// REFUND DESTINATION
// ============================================

export type RefundDestination =
    | "razorpay"
    | "student_wallet";

// ============================================
// REFUND RECORD
// ============================================

export interface Refund {
    refundId: string;

    paymentId: string;

    destination: RefundDestination;

    walletTransactionId: string | null;

    // Monetary values are stored in paise.

    amount: number;

    currency: "INR";

    reason: string;

    status: RefundStatus;

    requestedAt: string;

    processedAt: string | null;

    updatedAt: string;
}

// ============================================
// REFUND FILTERS
// ============================================

export interface RefundFilters {
    page?: number;

    limit?: number;

    status?: RefundStatus;
}

// ============================================
// REFUND PAGINATION
// ============================================

export interface RefundPagination {
    page: number;

    limit: number;

    total: number;

    totalPages: number;
}

// ============================================
// REFUND LIST RESPONSE
// ============================================

export interface MyRefundsResult {
    refunds: Refund[];

    pagination: RefundPagination;
}

// ============================================
// REFUND API RESPONSE
// ============================================

export interface RefundApiResponse<T> {
    success: boolean;

    message: string;

    data: T;
}