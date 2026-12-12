import type {
    RazorpayOrder,
    RazorpayPayment,
} from "./IPaymentGateway";

export interface RazorpayReconciliationOrder
    extends RazorpayOrder {

    status: string;

    amountPaid: number;

    amountDue: number;
}

export interface RazorpayReconciliationPayment
    extends RazorpayPayment {

    captured: boolean;

    amountRefunded: number | null;

    refundStatus: string | null;
}

export interface RazorpayOrderSearchResult {

    orders: RazorpayReconciliationOrder[];

    potentiallyTruncated: boolean;
}

export interface IPaymentReconciliationGateway {

    fetchOrder(
        orderId: string,
    ): Promise<RazorpayReconciliationOrder>;

    findOrdersByReceipt(
        receipt: string,
    ): Promise<RazorpayOrderSearchResult>;

    fetchOrderPayments(
        orderId: string,
    ): Promise<RazorpayReconciliationPayment[]>;
}