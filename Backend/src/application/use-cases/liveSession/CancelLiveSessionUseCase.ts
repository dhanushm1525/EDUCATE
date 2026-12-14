import { ICancelLiveSessionUseCase } from "../../interfaces/liveSession/ICancelLiveSessionUseCase";
import {
    CancelLiveSessionInput,
    ILiveSessionCancellationTransaction,
} from "../../interfaces/services/ILiveSessionCancellationTransaction";
import { ILiveSessionRefundProcessingService } from "../../interfaces/services/ILiveSessionRefundProcessingService";
import {
    CancelLiveSessionDTO,
    CancelLiveSessionRefundSummaryDTO,
} from "../../dtos/liveSessions/CancelLiveSessionDTO";
import { ILogger } from "../../interfaces/services/ILogger";
import { LiveSessionStatus } from "../../../shared/enums/LiveSessionStatus";
import { RefundStatus } from "../../../shared/enums/RefundStatus";

export class CancelLiveSessionUseCase implements ICancelLiveSessionUseCase {
    private static readonly REFUND_BATCH_SIZE = 5;

    constructor(
        private readonly _cancellationTransaction: ILiveSessionCancellationTransaction,
        private readonly _refundProcessingService: ILiveSessionRefundProcessingService,
        private readonly _logger: ILogger,
    ) {}

    async execute(
        input: CancelLiveSessionInput,
    ): Promise<CancelLiveSessionDTO> {
        // ============================================
        // CANCEL LIVE SESSION ATOMICALLY
        // ============================================
        const cancellation = await this._cancellationTransaction.execute(input);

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
            const batch = cancellation.refundIds.slice(
                index,
                index + CancelLiveSessionUseCase.REFUND_BATCH_SIZE,
            );

            const outcomes = await Promise.all(
                batch.map(
                    async (
                        refundId,
                    ): Promise<RefundStatus | "follow_up_required"> => {
                        try {
                            const result =
                                await this._refundProcessingService.process(refundId);
                            return result.status;
                        } catch (error: unknown) {
                            this._logger.error(
                                "Live session cancellation refund requires follow-up",
                                {
                                    liveSessionId: cancellation.liveSessionId,
                                    refundId,
                                    error:
                                        error instanceof Error
                                            ? error.message
                                            : "Unknown refund processing error",
                                },
                            );
                            return "follow_up_required";
                        }
                    },
                ),
            );

            // ============================================
            // UPDATE REFUND SUMMARY
            // ============================================
            for (const outcome of outcomes) {
                if (outcome === RefundStatus.PROCESSED) {
                    summary.processed += 1;
                } else if (outcome === RefundStatus.PROCESSING) {
                    summary.processing += 1;
                } else if (outcome === RefundStatus.FAILED) {
                    summary.failed += 1;
                } else {
                    summary.followUpRequired += 1;
                }
            }
        }

        // ============================================
        // LOG CANCELLATION RESULT
        // ============================================
        this._logger.info("Teacher live session cancellation processed", {
            liveSessionId: cancellation.liveSessionId,
            alreadyCancelled: cancellation.alreadyCancelled,
            refunds: summary,
        });

        // ============================================
        // RETURN CANCELLATION RESPONSE
        // ============================================
        return {
            liveSessionId: cancellation.liveSessionId,
            status: LiveSessionStatus.CANCELLED,
            alreadyCancelled: cancellation.alreadyCancelled,
            refunds: summary,
        };
    }
}