import { RefundStatus } from "../../../shared/enums/RefundStatus";

import { RefundDestination } from "../../../shared/enums/RefundDestination";

// ============================================
// REFUND RESPONSE DTO
// ============================================

export interface RefundResponseDTO {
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
// GET MY REFUNDS QUERY DTO
// ============================================

export interface GetMyRefundsQueryDTO {
  page: number;

  limit: number;

  status?: RefundStatus;
}

// ============================================
// MY REFUNDS RESPONSE DTO
// ============================================

export interface MyRefundsResponseDTO {
  refunds: RefundResponseDTO[];

  pagination: {
    page: number;

    limit: number;

    total: number;

    totalPages: number;
  };
}
