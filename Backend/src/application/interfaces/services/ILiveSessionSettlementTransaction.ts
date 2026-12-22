import { LiveSession } from "../../../domain/entities/LiveSession";

// ============================================
// LIVE SESSION SETTLEMENT INPUT
// ============================================

export interface LiveSessionSettlementInput {
    liveSessionId: string;
}

// ============================================
// LIVE SESSION SETTLEMENT OUTCOME
// ============================================

export type LiveSessionSettlementOutcome =
    | "settled"
    | "already_settled"
    | "review_required"
    | "attendance_pending"
    | "not_completed";

// ============================================
// LIVE SESSION SETTLEMENT RESULT
// ============================================

export interface LiveSessionSettlementResult {
    liveSession: LiveSession;

    outcome: LiveSessionSettlementOutcome;

    releasedBookingCount: number;

    // Monetary value in paise.
    releasedAmount: number;
}

// ============================================
// LIVE SESSION SETTLEMENT TRANSACTION
// ============================================

export interface ILiveSessionSettlementTransaction {
    execute(
        input: LiveSessionSettlementInput,
    ): Promise<LiveSessionSettlementResult>;
}