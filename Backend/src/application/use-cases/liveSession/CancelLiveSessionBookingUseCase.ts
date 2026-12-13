import { ICancelLiveSessionBookingUseCase } from "../../interfaces/liveSession/ICancelLiveSessionBookingUseCase";

import {
    CancelLiveSessionBookingInput,
    ILiveSessionBookingCancellationTransaction,
} from "../../interfaces/services/ILiveSessionBookingCancellationTransaction";

import { ILiveSessionRefundProcessingService } from "../../interfaces/services/ILiveSessionRefundProcessingService";

import { CancelLiveSessionBookingDTO } from "../../dtos/liveSessions/CancelLiveSessionBookingDTO";

import { RefundStatus } from "../../../shared/enums/RefundStatus";

import { LiveSessionBookingStatus } from "../../../shared/enums/LiveSessionBookingStatus";

export class CancelLiveSessionBookingUseCase
    implements ICancelLiveSessionBookingUseCase {

    constructor(

        private readonly _cancellationTransaction:
            ILiveSessionBookingCancellationTransaction,

        private readonly _refundProcessingService:
            ILiveSessionRefundProcessingService,

    ) { }

    async execute(
        input: CancelLiveSessionBookingInput,
    ): Promise<CancelLiveSessionBookingDTO> {

        // ============================================
        // CANCEL BOOKING ATOMICALLY
        // ============================================

        const cancellation =
            await this._cancellationTransaction.execute(
                input,
            );

        // ============================================
        // PROCESS ASSOCIATED REFUND
        // ============================================

        const refund =
            await this._refundProcessingService.process(
                cancellation.refundId,
            );

        // ============================================
        // DETERMINE CURRENT BOOKING STATUS
        // ============================================

        const bookingStatus =
            refund.status === RefundStatus.PROCESSED

                ? LiveSessionBookingStatus.REFUNDED

                : LiveSessionBookingStatus.REFUND_PENDING;

        // ============================================
        // RETURN CANCELLATION RESPONSE
        // ============================================

        return {

            bookingId:
                cancellation.bookingId,

            liveSessionId:
                cancellation.liveSessionId,

            refundId:
                cancellation.refundId,

            bookingStatus,

            refundStatus:
                refund.status,

            alreadyCancelled:
                cancellation.alreadyCancelled,
        };
    }
}