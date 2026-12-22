import {
    ILiveSessionSettlementRecoveryRepository,
    LiveSessionSettlementRecoveryClaim,
} from "../../domain/repositories/liveSessionRepositories/ILiveSessionSettlementRecoveryRepository";

import { ILogger } from "../interfaces/services/ILogger";

import { LiveSessionSettlementOutcome } from "../interfaces/services/ILiveSessionSettlementTransaction";

import { LiveSessionSettlementService } from "./LiveSessionSettlementService";

export interface LiveSessionSettlementRecoveryBatchResult {
    scanned: number;
    settled: number;
    rescheduled: number;
    reviewRequired: number;
    skipped: number;
    failed: number;
}

type RecoveryOutcome =
    | "settled"
    | "rescheduled"
    | "reviewRequired"
    | "skipped";

export class LiveSessionSettlementRecoveryService {
    private static readonly MAX_ATTEMPTS = 5;

    private static readonly BASE_RETRY_DELAY_MS = 30_000;

    private static readonly MAX_RETRY_DELAY_MS = 300_000;

    private static readonly CLAIM_LEASE_MS = 300_000;

    constructor(
        private readonly _recoveryRepository: ILiveSessionSettlementRecoveryRepository,

        private readonly _settlementService: Pick<
            LiveSessionSettlementService,
            "settle"
        >,

        private readonly _logger: ILogger,
    ) { }

    async processBatch(
        limit: number = 10,
    ): Promise<LiveSessionSettlementRecoveryBatchResult> {
        this.validateBatchSize(limit);

        const result: LiveSessionSettlementRecoveryBatchResult = {
            scanned: 0,
            settled: 0,
            rescheduled: 0,
            reviewRequired: 0,
            skipped: 0,
            failed: 0,
        };

        // Recover sessions whose final retry attempt was interrupted.
        while (result.scanned < limit) {
            const liveSessionId =
                await this._recoveryRepository.escalateNextExhausted(
                    new Date(),
                    LiveSessionSettlementRecoveryService.MAX_ATTEMPTS,
                );

            if (!liveSessionId) {
                break;
            }

            result.scanned++;

            result.reviewRequired++;

            this._logger.error(
                "Live session settlement requires administrative review",
                {
                    liveSessionId,

                    reason:
                        "Settlement recovery attempts exhausted",
                },
            );
        }

        // Process eligible settlement retry candidates.
        while (result.scanned < limit) {
            const now = new Date();

            const leaseExpiresAt = new Date(
                now.getTime() +
                LiveSessionSettlementRecoveryService.CLAIM_LEASE_MS,
            );

            const claim = await this._recoveryRepository.claimNext({
                now,

                leaseExpiresAt,

                maxAttempts:
                    LiveSessionSettlementRecoveryService.MAX_ATTEMPTS,
            });

            if (!claim) {
                break;
            }

            result.scanned++;

            try {
                const outcome = await this.processClaim(claim);

                result[outcome]++;
            } catch (error: unknown) {
                result.failed++;

                this._logger.error(
                    "Unable to process live session settlement recovery claim",
                    {
                        liveSessionId: claim.liveSessionId,

                        attempt: claim.attempt,

                        message:
                            error instanceof Error
                                ? error.message
                                : String(error),
                    },
                );

                // The claim remains recoverable after its lease expires.
            }
        }

        return result;
    }

    private async processClaim(
        claim: LiveSessionSettlementRecoveryClaim,
    ): Promise<RecoveryOutcome> {
        let outcome: LiveSessionSettlementOutcome;

        try {
            const settlementResult =
                await this._settlementService.settle(
                    claim.liveSessionId,
                );

            outcome = settlementResult.outcome;
        } catch (error: unknown) {
            this._logger.error(
                "Live session settlement retry failed",
                {
                    liveSessionId: claim.liveSessionId,

                    attempt: claim.attempt,

                    message:
                        error instanceof Error
                            ? error.message
                            : String(error),
                },
            );

            return this.retryOrEscalate(
                claim,
                "Automatic live session settlement attempt failed",
            );
        }

        switch (outcome) {
            case "settled":
                this._logger.info(
                    "Live session settlement recovered successfully",
                    {
                        liveSessionId: claim.liveSessionId,

                        attempt: claim.attempt,
                    },
                );

                return "settled";

            case "already_settled":
                return "skipped";

            case "review_required":
                this._logger.warn(
                    "Live session settlement requires administrative review",
                    {
                        liveSessionId: claim.liveSessionId,

                        attempt: claim.attempt,
                    },
                );

                return "reviewRequired";

            case "attendance_pending":
                return this.retryOrEscalate(
                    claim,
                    "Teacher attendance records are not finalized",
                );

            case "not_completed":
                this._logger.warn(
                    "Settlement recovery skipped for non-completed session",
                    {
                        liveSessionId: claim.liveSessionId,
                    },
                );

                return "skipped";

            default:
                throw new Error(
                    "Unexpected live session settlement outcome",
                );
        }
    }

    private async retryOrEscalate(
        claim: LiveSessionSettlementRecoveryClaim,

        reason: string,
    ): Promise<RecoveryOutcome> {
        if (
            claim.attempt >=
            LiveSessionSettlementRecoveryService.MAX_ATTEMPTS
        ) {
            const reviewReason =
                `${reason}. Maximum automatic settlement ` +
                "recovery attempts reached. Administrative review required.";

            const markedForReview =
                await this._recoveryRepository.markReviewRequired({
                    liveSessionId: claim.liveSessionId,

                    claimId: claim.claimId,

                    reason: reviewReason,
                });

            if (!markedForReview) {
                return "skipped";
            }

            this._logger.error(
                "Live session settlement recovery exhausted",
                {
                    liveSessionId: claim.liveSessionId,

                    attempt: claim.attempt,

                    reason: reviewReason,
                },
            );

            return "reviewRequired";
        }

        const retryDelay = this.calculateRetryDelay(
            claim.attempt,
        );

        const retryAfter = new Date(
            Date.now() + retryDelay,
        );

        const rescheduled =
            await this._recoveryRepository.reschedule({
                liveSessionId: claim.liveSessionId,

                claimId: claim.claimId,

                retryAfter,

                reason,
            });

        if (!rescheduled) {
            return "skipped";
        }

        this._logger.warn(
            "Live session settlement recovery rescheduled",
            {
                liveSessionId: claim.liveSessionId,

                attempt: claim.attempt,

                retryAfter,

                retryDelayMs: retryDelay,

                reason,
            },
        );

        return "rescheduled";
    }

    private calculateRetryDelay(
        attempt: number,
    ): number {
        const exponentialDelay =
            LiveSessionSettlementRecoveryService.BASE_RETRY_DELAY_MS *
            Math.pow(2, Math.max(0, attempt - 1));

        return Math.min(
            exponentialDelay,

            LiveSessionSettlementRecoveryService.MAX_RETRY_DELAY_MS,
        );
    }

    private validateBatchSize(limit: number): void {
        if (
            !Number.isSafeInteger(limit) ||
            limit < 1 ||
            limit > 100
        ) {
            throw new Error(
                "Invalid live session settlement recovery batch size",
            );
        }
    }
}