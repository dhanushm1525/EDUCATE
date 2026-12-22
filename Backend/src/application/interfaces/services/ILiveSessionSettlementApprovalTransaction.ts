import { LiveSession } from "../../../domain/entities/LiveSession";

// ============================================
// ADMIN SETTLEMENT APPROVAL INPUT
// ============================================

export interface LiveSessionSettlementApprovalInput {
    liveSessionId: string;

    adminId: string;

    reason: string;

    expectedUpdatedAt: Date;
}

// ============================================
// ADMIN SETTLEMENT APPROVAL OUTCOME
// ============================================

export type LiveSessionSettlementApprovalOutcome =
    | "approved"
    | "already_approved";

// ============================================
// ADMIN SETTLEMENT APPROVAL RESULT
// ============================================

export interface LiveSessionSettlementApprovalResult {
    liveSession: LiveSession;

    outcome: LiveSessionSettlementApprovalOutcome;

    releasedBookingCount: number;

    releasedAmount: number;
}

// ============================================
// ADMIN SETTLEMENT APPROVAL TRANSACTION
// ============================================

export interface ILiveSessionSettlementApprovalTransaction {
    approve(
        input: LiveSessionSettlementApprovalInput,
    ): Promise<LiveSessionSettlementApprovalResult>;
}