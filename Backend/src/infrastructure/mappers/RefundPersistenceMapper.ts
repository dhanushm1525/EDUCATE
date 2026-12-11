import { Refund } from "../../domain/entities/Refund";

import { RefundDocument } from "../database/models/RefundModel";

export class RefundPersistenceMapper {
    static toDomain(
        document: RefundDocument,
    ): Refund {
        return {
            refundId: document._id.toString(),

            paymentId: document.paymentId.toString(),

            userId: document.userId.toString(),

            requestId: document.requestId,

            razorpayRefundId:
                document.razorpayRefundId,

            amount: document.amount,

            currency: document.currency,

            reason: document.reason,

            status: document.status,

            requestedBy:
                document.requestedBy.toString(),

            requestedAt: document.requestedAt,

            processedAt: document.processedAt,

            failureReason: document.failureReason,

            createdAt: document.createdAt,

            updatedAt: document.updatedAt,
        };
    }

    static toPersistence(refund: Refund) {
        return {
            paymentId: refund.paymentId,

            userId: refund.userId,

            requestId: refund.requestId,

            razorpayRefundId:
                refund.razorpayRefundId,

            amount: refund.amount,

            currency: refund.currency,

            reason: refund.reason,

            status: refund.status,

            requestedBy: refund.requestedBy,

            requestedAt: refund.requestedAt,

            processedAt: refund.processedAt,

            failureReason: refund.failureReason,
        };
    }
}