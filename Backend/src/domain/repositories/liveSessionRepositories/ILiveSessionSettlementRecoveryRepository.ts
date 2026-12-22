export interface LiveSessionSettlementRecoveryClaim {
    liveSessionId: string;
    claimId: string;
    attempt: number;
}

export interface ClaimLiveSessionSettlementRecoveryInput {
    now: Date;
    leaseExpiresAt: Date;
    maxAttempts: number;
}

export interface RescheduleLiveSessionSettlementRecoveryInput {
    liveSessionId: string;
    claimId: string;
    retryAfter: Date;
    reason: string;
}

export interface MarkLiveSessionSettlementReviewRequiredInput {
    liveSessionId: string;
    claimId: string;
    reason: string;
}

export interface ILiveSessionSettlementRecoveryRepository {
    claimNext(
        input: ClaimLiveSessionSettlementRecoveryInput,
    ): Promise<LiveSessionSettlementRecoveryClaim | null>;

    reschedule(
        input: RescheduleLiveSessionSettlementRecoveryInput,
    ): Promise<boolean>;

    markReviewRequired(
        input: MarkLiveSessionSettlementReviewRequiredInput,
    ): Promise<boolean>;

    escalateNextExhausted(
        now: Date,
        maxAttempts: number,
    ): Promise<string | null>;
}