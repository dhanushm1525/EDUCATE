import { Refund } from "../../entities/Refund";

import { RefundStatus } from "../../../shared/enums/RefundStatus";

export interface RefundListQuery {
    page: number;

    limit: number;

    status?: RefundStatus;

    userId?: string;

    paymentId?: string;
}

export interface RefundListResult {
    refunds: Refund[];

    total: number;
}

export interface IRefundRepository {
    findById(
        refundId: string,
    ): Promise<Refund | null>;

    findByRequestId(
        requestId: string,
    ): Promise<Refund | null>;

    findByRazorpayRefundId(
        razorpayRefundId: string,
    ): Promise<Refund | null>;

    findByPaymentId(
        paymentId: string,
    ): Promise<Refund[]>;

    findAll(
        query: RefundListQuery,
    ): Promise<RefundListResult>;

    findPendingReconciliation(
        limit: number,
    ): Promise<Refund[]>;
}