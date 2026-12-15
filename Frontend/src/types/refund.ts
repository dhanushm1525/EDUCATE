// ============================================
// REFUND STATUS
// ============================================

export type RefundStatus =
    | "requested"
    | "processing"
    | "processed"
    | "failed";

// ============================================
// REFUND RECORD
// ============================================

export interface Refund {
    refundId: string;

    paymentId: string;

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