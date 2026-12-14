import { ICancelLiveSessionUseCase } from "../../interfaces/liveSession/ICancelLiveSessionUseCase";

import {
    CancelLiveSessionInput,
    ILiveSessionCancellationTransaction,
} from "../../interfaces/services/ILiveSessionCancellationTransaction";

import { ILiveSessionRefundProcessingService } from "../../interfaces/services/ILiveSessionRefundProcessingService";

import { ILiveSessionClassroomNotifier } from "../../interfaces/services/ILiveSessionClassroomNotifier";

import {
    CancelLiveSessionDTO,
    CancelLiveSessionRefundSummaryDTO,
} from "../../dtos/liveSessions/CancelLiveSessionDTO";

import { ILogger } from "../../interfaces/services/ILogger";

import { LiveSessionStatus } from "../../../shared/enums/LiveSessionStatus";

import { RefundStatus } from "../../../shared/enums/RefundStatus";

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

export class CancelLiveSessionUseCase
    implements ICancelLiveSessionUseCase {
    private static readonly REFUND_BATCH_SIZE = 5;

    constructor(
        private readonly _cancellationTransaction:
            ILiveSessionCancellationTransaction,

        private readonly _refundProcessingService:
            ILiveSessionRefundProcessingService,

        private readonly _logger: ILogger,

        private readonly _classroomNotifier:
            ILiveSessionClassroomNotifier,
    ) { }

    async execute(
        input: CancelLiveSessionInput,
    ): Promise<CancelLiveSessionDTO> {
        // ============================================
        // CANCEL LIVE SESSION ATOMICALLY
        // ============================================

        const cancellation =
            await this._cancellationTransaction.execute(
                input,
            );

        // ============================================
        // CLOSE ACTIVE CLASSROOM
        // ============================================

        await this.closeClassroom(
            cancellation.liveSessionId,
        );

        // ============================================
        // INITIALIZE REFUND SUMMARY
        // ============================================

        const summary: CancelLiveSessionRefundSummaryDTO = {
            total: cancellation.refundIds.length,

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

            index < cancellation.refundIds.length;

            index += CancelLiveSessionUseCase.REFUND_BATCH_SIZE
        ) {
            const batch =
                cancellation.refundIds.slice(
                    index,

                    index +
                    CancelLiveSessionUseCase.REFUND_BATCH_SIZE,
                );

            const outcomes =
                await Promise.all(
                    batch.map((refundId) =>
                        this.processRefund(
                            cancellation.liveSessionId,

                            refundId,
                        ),
                    ),
                );

            // ============================================
            // UPDATE REFUND SUMMARY
            // ============================================

            for (const outcome of outcomes) {
                const counter =
                    REFUND_OUTCOME_COUNTER[outcome];

                summary[counter] += 1;
            }
        }

        // ============================================
        // LOG CANCELLATION RESULT
        // ============================================

        this._logger.info(
            "Teacher live session cancellation processed",
            {
                liveSessionId:
                    cancellation.liveSessionId,

                alreadyCancelled:
                    cancellation.alreadyCancelled,

                refunds: summary,
            },
        );

        // ============================================
        // RETURN CANCELLATION RESPONSE
        // ============================================

        return {
            liveSessionId:
                cancellation.liveSessionId,

            status:
                LiveSessionStatus.CANCELLED,

            alreadyCancelled:
                cancellation.alreadyCancelled,

            refunds:
                summary,
        };
    }

    // ============================================
    // CLOSE CLASSROOM
    // ============================================

    private async closeClassroom(
        liveSessionId: string,
    ): Promise<void> {
        try {
            await this._classroomNotifier.closeClassroom(
                liveSessionId,

                LiveSessionStatus.CANCELLED,
            );
        } catch (error: unknown) {
            this._logger.error(
                "Failed to notify live classroom cancellation",
                {
                    liveSessionId,

                    error:
                        error instanceof Error
                            ? error.message
                            : "Unknown classroom notification error",
                },
            );
        }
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
                await this._refundProcessingService.process(
                    refundId,
                );

            return result.status;
        } catch (error: unknown) {
            this._logger.error(
                "Live session cancellation refund requires follow-up",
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