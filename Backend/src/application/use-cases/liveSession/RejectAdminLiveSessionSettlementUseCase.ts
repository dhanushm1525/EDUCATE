import {
    IRejectAdminLiveSessionSettlementUseCase,
    RejectAdminLiveSessionSettlementInput,
} from "../../interfaces/liveSession/IRejectAdminLiveSessionSettlementUseCase";

import { ILiveSessionSettlementRejectionTransaction } from "../../interfaces/services/ILiveSessionSettlementRejectionTransaction";

import { ILiveSessionRefundProcessingService } from "../../interfaces/services/ILiveSessionRefundProcessingService";

import { ILogger } from "../../interfaces/services/ILogger";

import { AdminLiveSessionSettlementRejectionResponseDTO } from "../../dtos/liveSessions/AdminLiveSessionSettlementRejectionDTO";

import { CancelLiveSessionRefundSummaryDTO } from "../../dtos/liveSessions/CancelLiveSessionDTO";

import { LiveSessionResponseMapper } from "../../mappers/LiveSessionResponseMapper";

import { RefundStatus } from "../../../shared/enums/RefundStatus";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

// ============================================
// REFUND OUTCOME TYPES
// ============================================

type RefundOutcome =
    | RefundStatus
    | "follow_up_required";

type RefundSummaryCounter = keyof Omit<
    CancelLiveSessionRefundSummaryDTO,
    "total"
>;

// ============================================
// REFUND OUTCOME CLASSIFICATION
// ============================================

const REFUND_OUTCOME_COUNTER = {
    [RefundStatus.REQUESTED]:
        "followUpRequired",

    [RefundStatus.PROCESSING]:
        "processing",

    [RefundStatus.PROCESSED]:
        "processed",

    [RefundStatus.FAILED]:
        "failed",

    follow_up_required:
        "followUpRequired",
} as const satisfies Record<
    RefundOutcome,
    RefundSummaryCounter
>;

// ============================================
// ADMIN SETTLEMENT REJECTION USE CASE
// ============================================

export class RejectAdminLiveSessionSettlementUseCase
    implements IRejectAdminLiveSessionSettlementUseCase {
    private static readonly REFUND_BATCH_SIZE = 5;

    constructor(
        private readonly _rejectionTransaction:
            ILiveSessionSettlementRejectionTransaction,

        private readonly _refundProcessingService:
            ILiveSessionRefundProcessingService,

        private readonly _logger:
            ILogger,
    ) { }

    // ============================================
    // EXECUTE SETTLEMENT REJECTION
    // ============================================

    async execute(
        input: RejectAdminLiveSessionSettlementInput,
    ): Promise<AdminLiveSessionSettlementRejectionResponseDTO> {
        // ============================================
        // VALIDATE REJECTION REASON
        // ============================================

        if (
            typeof input.reason !== "string" ||
            input.reason.trim().length === 0 ||
            input.reason.trim().length > 500
        ) {
            throw new AppError(
                "Rejection reason must contain between 1 and 500 characters",

                HttpStatusCode.BAD_REQUEST,
            );
        }

        // ============================================
        // VALIDATE REVIEW VERSION
        // ============================================

        if (
            typeof input.expectedUpdatedAt !== "string"
        ) {
            throw new AppError(
                "Invalid settlement review version",

                HttpStatusCode.BAD_REQUEST,
            );
        }

        const expectedUpdatedAt =
            new Date(
                input.expectedUpdatedAt,
            );

        if (
            !Number.isFinite(
                expectedUpdatedAt.getTime(),
            )
        ) {
            throw new AppError(
                "Invalid settlement review version",

                HttpStatusCode.BAD_REQUEST,
            );
        }

        // ============================================
        // REJECT SETTLEMENT ATOMICALLY
        // ============================================

        const rejection =
            await this._rejectionTransaction.reject({
                liveSessionId:
                    input.liveSessionId,

                adminId:
                    input.adminId,

                reason:
                    input.reason.trim(),

                expectedUpdatedAt,
            });

        // The database transaction is now committed.
        //
        // External payment gateway calls must happen
        // outside the database transaction.

        // ============================================
        // INITIALIZE REFUND SUMMARY
        // ============================================

        const summary:
            CancelLiveSessionRefundSummaryDTO = {
            total:
                rejection.refundIds.length,

            processed: 0,

            processing: 0,

            failed: 0,

            followUpRequired: 0,
        };

        // ============================================
        // PROCESS REFUNDS IN SMALL BATCHES
        // ============================================

        for (
            let index = 0;

            index < rejection.refundIds.length;

            index +=
            RejectAdminLiveSessionSettlementUseCase
                .REFUND_BATCH_SIZE
        ) {
            const batch =
                rejection.refundIds.slice(
                    index,

                    index +
                    RejectAdminLiveSessionSettlementUseCase
                        .REFUND_BATCH_SIZE,
                );

            const outcomes =
                await Promise.all(
                    batch.map(
                        (refundId) =>
                            this.processRefund(
                                input.liveSessionId,

                                refundId,
                            ),
                    ),
                );

            // ==========================================
            // UPDATE REFUND SUMMARY
            // ==========================================

            for (const outcome of outcomes) {
                const counter =
                    REFUND_OUTCOME_COUNTER[outcome];

                summary[counter] += 1;
            }
        }

        // ============================================
        // LOG ADMINISTRATIVE DECISION
        // ============================================

        this._logger.info(
            "Administrative live session settlement rejection processed",

            {
                liveSessionId:
                    input.liveSessionId,

                adminId:
                    input.adminId,

                outcome:
                    rejection.outcome,

                refundRequestedAmount:
                    rejection.refundAmount,

                refunds:
                    summary,
            },
        );

        // ============================================
        // RETURN REJECTION RESPONSE
        // ============================================

        const liveSession =
            rejection.liveSession;

        return {
            liveSession:
                LiveSessionResponseMapper.toDTO(
                    liveSession,
                ),

            administrativeReview: {
                reviewedBy:
                    liveSession.completionReviewedBy ??
                    null,

                reviewedAt:
                    liveSession.completionReviewedAt
                        ?.toISOString() ?? null,

                reason:
                    liveSession.completionReviewReason ??
                    null,
            },

            outcome:
                rejection.outcome,

            refundRequestedBookingCount:
                rejection.refundedBookingCount,

            refundRequestedAmount:
                rejection.refundAmount,

            refunds:
                summary,
        };
    }

    // ============================================
    // PROCESS INDIVIDUAL REFUND
    // ============================================

    private async processRefund(
        liveSessionId: string,

        refundId: string,
    ): Promise<RefundOutcome> {
        try {
            const result =
                await this._refundProcessingService
                    .process(refundId);

            return result.status;
        } catch (error: unknown) {
            // ==========================================
            // PRESERVE SUCCESSFUL REJECTION
            // ==========================================

            this._logger.error(
                "Rejected live session refund requires follow-up",

                {
                    liveSessionId,

                    refundId,

                    error:
                        error instanceof Error
                            ? error.message
                            : "Unknown refund processing error",
                },
            );

            return "follow_up_required";
        }
    }
}