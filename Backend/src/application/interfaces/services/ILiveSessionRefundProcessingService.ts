import { RefundStatus } from "../../../shared/enums/RefundStatus";

export interface ProcessLiveSessionRefundResult {

    refundId: string;

    status: RefundStatus;
}

export interface ILiveSessionRefundProcessingService {

    process(
        refundId: string,
    ): Promise<ProcessLiveSessionRefundResult>;
}