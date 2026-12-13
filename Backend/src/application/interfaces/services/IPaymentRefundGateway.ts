export type GatewayRefundStatus =
    | "pending"
    | "processed"
    | "failed";

export interface CreateGatewayRefundInput {

    refundId: string;

    razorpayPaymentId: string;

    amount: number;
}

export interface GatewayRefund {

    id: string;

    paymentId: string;

    amount: number;

    currency: "INR";

    receipt: string | null;

    status: GatewayRefundStatus;
}

export interface IPaymentRefundGateway {

    createRefund(
        input: CreateGatewayRefundInput,
    ): Promise<GatewayRefund>;

    fetchRefund(
        razorpayRefundId: string,
    ): Promise<GatewayRefund>;
}