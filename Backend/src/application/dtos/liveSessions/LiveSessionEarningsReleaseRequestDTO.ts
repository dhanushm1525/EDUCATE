import { LiveSessionCompletionStatus } from "../../../shared/enums/LiveSessionCompletionStatus";

// ============================================
// TEACHER EARNINGS RELEASE REQUEST
// ============================================

export interface LiveSessionEarningsReleaseRequestDTO {
  reason: string;
}

// ============================================
// EARNINGS RELEASE REQUEST RESPONSE
// ============================================

export interface LiveSessionEarningsReleaseRequestResponseDTO {
  liveSessionId: string;

  completionStatus: LiveSessionCompletionStatus;

  earningsReleaseRequestReason: string;

  earningsReleaseRequestedAt: string;
}
