import { randomUUID } from "node:crypto";

import {
    ILiveSessionSettlementRecoveryRepository,
    LiveSessionSettlementRecoveryClaim,
    ClaimLiveSessionSettlementRecoveryInput,
    RescheduleLiveSessionSettlementRecoveryInput,
    MarkLiveSessionSettlementReviewRequiredInput,
} from "../../domain/repositories/liveSessionRepositories/ILiveSessionSettlementRecoveryRepository";

import { LiveSessionModel } from "../database/models/LiveSessionModel";

import { LiveSessionStatus } from "../../shared/enums/LiveSessionStatus";

import { LiveSessionCompletionStatus } from "../../shared/enums/LiveSessionCompletionStatus";

export class MongoLiveSessionSettlementRecoveryRepository
    implements ILiveSessionSettlementRecoveryRepository {
    private static readonly MAX_REASON_LENGTH = 1000;

    private pendingSettlementFilter() {
        return {
            status: LiveSessionStatus.COMPLETED,
            completionStatus: LiveSessionCompletionStatus.NOT_EVALUATED,
            earningsReleasedAt: null,
        };
    }

    private normalizeReason(reason: string): string {
        const normalizedReason = reason.trim();

        return (
            normalizedReason || "Live session settlement recovery failed"
        ).slice(
            0,
            MongoLiveSessionSettlementRecoveryRepository.MAX_REASON_LENGTH,
        );
    }

    async claimNext(
        input: ClaimLiveSessionSettlementRecoveryInput,
    ): Promise<LiveSessionSettlementRecoveryClaim | null> {
        const claimId = randomUUID();

        const liveSession = await LiveSessionModel.findOneAndUpdate(
            {
                ...this.pendingSettlementFilter(),

                settlementRetryAfter: {
                    $type: "date",
                    $lte: input.now,
                },

                settlementRetryCount: {
                    $gte: 0,
                    $lt: input.maxAttempts,
                },
            },
            {
                $set: {
                    settlementRetryClaimId: claimId,
                    settlementLastAttemptAt: input.now,
                    settlementRetryAfter: input.leaseExpiresAt,
                },

                $inc: {
                    settlementRetryCount: 1,
                },
            },
            {
                new: true,

                sort: {
                    settlementRetryAfter: 1,
                    _id: 1,
                },

                runValidators: true,

                writeConcern: {
                    w: "majority",
                },
            },
        ).exec();

        if (!liveSession) {
            return null;
        }

        return {
            liveSessionId: String(liveSession._id),
            claimId,
            attempt: liveSession.settlementRetryCount,
        };
    }

    async reschedule(
        input: RescheduleLiveSessionSettlementRecoveryInput,
    ): Promise<boolean> {
        const result = await LiveSessionModel.updateOne(
            {
                _id: input.liveSessionId,

                ...this.pendingSettlementFilter(),

                settlementRetryClaimId: input.claimId,
            },
            {
                $set: {
                    settlementRetryAfter: input.retryAfter,

                    settlementLastError: this.normalizeReason(
                        input.reason,
                    ),
                },

                $unset: {
                    settlementRetryClaimId: 1,
                },
            },
            {
                runValidators: true,

                writeConcern: {
                    w: "majority",
                },
            },
        ).exec();

        return result.modifiedCount === 1;
    }

    async markReviewRequired(
        input: MarkLiveSessionSettlementReviewRequiredInput,
    ): Promise<boolean> {
        const reason = this.normalizeReason(input.reason);

        const result = await LiveSessionModel.updateOne(
            {
                _id: input.liveSessionId,

                ...this.pendingSettlementFilter(),

                settlementRetryClaimId: input.claimId,
            },
            {
                $set: {
                    completionStatus:
                        LiveSessionCompletionStatus.REVIEW_REQUIRED,

                    completionReason: reason,

                    settlementLastError: reason,
                },

                $unset: {
                    settlementRetryAfter: 1,
                    settlementRetryClaimId: 1,
                },
            },
            {
                runValidators: true,

                writeConcern: {
                    w: "majority",
                },
            },
        ).exec();

        return result.modifiedCount === 1;
    }

    async escalateNextExhausted(
        now: Date,
        maxAttempts: number,
    ): Promise<string | null> {
        const reason =
            "Automatic settlement recovery attempts exhausted. " +
            "Administrative review is required.";

        const liveSession = await LiveSessionModel.findOneAndUpdate(
            {
                ...this.pendingSettlementFilter(),

                settlementRetryAfter: {
                    $type: "date",
                    $lte: now,
                },

                settlementRetryCount: {
                    $gte: maxAttempts,
                },
            },
            {
                $set: {
                    completionStatus:
                        LiveSessionCompletionStatus.REVIEW_REQUIRED,

                    completionReason: reason,
                },

                $unset: {
                    settlementRetryAfter: 1,
                    settlementRetryClaimId: 1,
                },
            },
            {
                new: true,

                sort: {
                    settlementRetryAfter: 1,
                    _id: 1,
                },

                runValidators: true,

                writeConcern: {
                    w: "majority",
                },
            },
        ).exec();

        if (!liveSession) {
            return null;
        }

        return String(liveSession._id);
    }
}