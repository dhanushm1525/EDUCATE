import { LiveSession } from "../../../domain/entities/LiveSession";

// ============================================
// ADMIN SETTLEMENT REJECTION INPUT
// ============================================

export interface LiveSessionSettlementRejectionInput {
  liveSessionId: string;

  adminId: string;

  reason: string;

  expectedUpdatedAt: Date;
}

// ============================================
// ADMIN SETTLEMENT REJECTION OUTCOME
// ============================================

export type LiveSessionSettlementRejectionOutcome =
  | "rejected"
  | "already_rejected";

// ============================================
// ADMIN SETTLEMENT REJECTION RESULT
// ============================================

export interface LiveSessionSettlementRejectionResult {
  liveSession: LiveSession;

  outcome: LiveSessionSettlementRejectionOutcome;

  refundIds: string[];

  refundedBookingCount: number;

  refundAmount: number;
}

// ============================================
// ADMIN SETTLEMENT REJECTION TRANSACTION
// ============================================

export interface ILiveSessionSettlementRejectionTransaction {
  reject(
    input: LiveSessionSettlementRejectionInput,
  ): Promise<LiveSessionSettlementRejectionResult>;
}