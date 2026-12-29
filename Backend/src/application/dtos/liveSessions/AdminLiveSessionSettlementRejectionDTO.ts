import { LiveSessionResponseDTO } from "./LiveSessionResponseDTO";

import { AdminSettlementReviewDecisionDTO } from "./AdminLiveSessionSettlementReviewDetailsDTO";

import { CancelLiveSessionRefundSummaryDTO } from "./CancelLiveSessionDTO";

// ============================================
// ADMIN SETTLEMENT REJECTION REQUEST
// ============================================

export interface AdminLiveSessionSettlementRejectionDTO {
  reason: string;

  expectedUpdatedAt: string;
}

// ============================================
// ADMIN SETTLEMENT REJECTION RESPONSE
// ============================================

export interface AdminLiveSessionSettlementRejectionResponseDTO {
  liveSession: LiveSessionResponseDTO;

  administrativeReview: AdminSettlementReviewDecisionDTO;

  outcome: "rejected" | "already_rejected";

  refundRequestedBookingCount: number;

  refundRequestedAmount: number;

  refunds: CancelLiveSessionRefundSummaryDTO;
}
