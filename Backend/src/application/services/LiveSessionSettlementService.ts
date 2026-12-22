import {
    ILiveSessionSettlementTransaction,
    LiveSessionSettlementResult,
} from "../interfaces/services/ILiveSessionSettlementTransaction";

import { ILogger } from "../interfaces/services/ILogger";

export class LiveSessionSettlementService {
    constructor(
        private readonly _settlementTransaction:
            ILiveSessionSettlementTransaction,

        private readonly _logger: ILogger,
    ) { }

    // ============================================
    // SETTLE LIVE SESSION
    // ============================================

    async settle(
        liveSessionId: string,
    ): Promise<LiveSessionSettlementResult> {
        try {
            // ============================================
            // EXECUTE FINANCIAL SETTLEMENT
            // ============================================

            const result =
                await this._settlementTransaction.execute({
                    liveSessionId,
                });

            // ============================================
            // HANDLE SETTLEMENT OUTCOME
            // ============================================

            switch (result.outcome) {
                case "settled": {
                    this._logger.info(
                        "Live session earnings settled successfully",
                        {
                            liveSessionId,

                            teacherId:
                                result.liveSession.teacherId,

                            releasedBookingCount:
                                result.releasedBookingCount,

                            releasedAmount:
                                result.releasedAmount,
                        },
                    );

                    break;
                }

                case "already_settled": {
                    this._logger.debug(
                        "Live session earnings were already settled",
                        {
                            liveSessionId,
                        },
                    );

                    break;
                }

                case "review_required": {
                    this._logger.warn(
                        "Live session completion requires administrative review",
                        {
                            liveSessionId,

                            teacherId:
                                result.liveSession.teacherId,

                            completionStatus:
                                result.liveSession.completionStatus,

                            reason:
                                result.liveSession.completionReason,
                        },
                    );

                    break;
                }

                case "attendance_pending": {
                    this._logger.debug(
                        "Live session settlement is waiting for attendance finalization",
                        {
                            liveSessionId,

                            teacherId:
                                result.liveSession.teacherId,
                        },
                    );

                    break;
                }

                case "not_completed": {
                    this._logger.debug(
                        "Live session is not eligible for settlement yet",
                        {
                            liveSessionId,

                            status:
                                result.liveSession.status,
                        },
                    );

                    break;
                }
            }

            return result;
        } catch (error: unknown) {
            // ============================================
            // RECORD SETTLEMENT FAILURE
            // ============================================

            this._logger.error(
                "Live session earnings settlement failed",
                {
                    liveSessionId,

                    error:
                        error instanceof Error
                            ? error.message
                            : "Unknown settlement error",
                },
            );

            // Preserve the failure so callers can
            // handle it or schedule another attempt.

            throw error;
        }
    }
}