import { RefundStatus } from "../../../shared/enums/RefundStatus";

import { GatewayRefund } from "./IPaymentRefundGateway";

export type PrepareLiveSessionRefundResult =
    | {
        status:
            | RefundStatus.PROCESSED
            | RefundStatus.FAILED;
    }
    | {
        status: RefundStatus.PROCESSING;

        refundId: string;

        razorpayPaymentId: string;

        razorpayRefundId?: string;

        amount: number;
    };

export interface ILiveSessionRefundProcessingTransaction {

    prepare(
        refundId: string,
    ): Promise<PrepareLiveSessionRefundResult>;

    recordGatewayResult(
        refundId: string,
        gatewayRefund: GatewayRefund,
    ): Promise<RefundStatus>;
}