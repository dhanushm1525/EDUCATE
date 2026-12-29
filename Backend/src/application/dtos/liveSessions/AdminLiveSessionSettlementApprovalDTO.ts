import { LiveSessionResponseDTO } from "./LiveSessionResponseDTO";

import { AdminSettlementReviewDecisionDTO } from "./AdminLiveSessionSettlementReviewDetailsDTO";

// ============================================
// ADMIN SETTLEMENT APPROVAL REQUEST
// ============================================

export interface ApproveAdminLiveSessionSettlementDTO {
  reason: string;

  expectedUpdatedAt: string;
}

// ============================================
// ADMIN SETTLEMENT APPROVAL RESPONSE
// ============================================

export interface AdminLiveSessionSettlementApprovalResponseDTO {
  liveSession: LiveSessionResponseDTO;

  administrativeReview: AdminSettlementReviewDecisionDTO;

  outcome: "approved" | "already_approved";

  releasedBookingCount: number;

  releasedAmount: number;
}
