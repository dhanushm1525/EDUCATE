import { LiveSessionStatus } from "../../../shared/enums/LiveSessionStatus";

export interface CancelLiveSessionRefundSummaryDTO {

    total: number;

    processed: number;

    processing: number;

    failed: number;

    followUpRequired: number;
}

export interface CancelLiveSessionDTO {

    liveSessionId: string;

    status: LiveSessionStatus.CANCELLED;

    alreadyCancelled: boolean;

    refunds: CancelLiveSessionRefundSummaryDTO;
}