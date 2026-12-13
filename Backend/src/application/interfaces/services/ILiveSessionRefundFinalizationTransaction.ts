import { GatewayRefund } from "./IPaymentRefundGateway";

export interface FinalizeLiveSessionRefundInput {

    refundId: string;

    gatewayRefund: GatewayRefund;
}

export interface FinalizeLiveSessionRefundResult {

    refundId: string;

    paymentId: string;

    bookingId: string;

    bookingUpdated: boolean;

    alreadyProcessed: boolean;
}

export interface ILiveSessionRefundFinalizationTransaction {

    execute(
        input: FinalizeLiveSessionRefundInput,
    ): Promise<FinalizeLiveSessionRefundResult>;
}