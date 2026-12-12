import { Types } from "mongoose";

import { LiveSessionCheckoutIntent } from "../../domain/entities/LiveSessionCheckoutIntent";

import { LiveSessionCheckoutIntentDocument } from "../database/models/LiveSessionCheckoutIntentModel";

export class LiveSessionCheckoutIntentPersistenceMapper {
    static toDomain(
        document: LiveSessionCheckoutIntentDocument,
    ): LiveSessionCheckoutIntent {
        return {
            checkoutIntentId: document._id.toString(),

            bookingId: document.bookingId.toString(),

            liveSessionId: document.liveSessionId.toString(),

            userId: document.userId.toString(),

            reservationAttemptId: document.reservationAttemptId,

            amount: document.amount,

            currency: document.currency,

            reservationExpiresAt: document.reservationExpiresAt,

            receipt: document.receipt,

            razorpayOrderId: document.razorpayOrderId,

            paymentId: document.paymentId?.toString(),

            status: document.status,

            gatewayRequestStartedAt: document.gatewayRequestStartedAt,

            orderCreatedAt: document.orderCreatedAt,

            completedAt: document.completedAt,

            failedAt: document.failedAt,

            reconciliationRequiredAt: document.reconciliationRequiredAt,

            failureReason: document.failureReason,

            createdAt: document.createdAt,

            updatedAt: document.updatedAt,
        };
    }

    static toPersistence(
        intent: LiveSessionCheckoutIntent,
    ): Partial<LiveSessionCheckoutIntentDocument> {
        return {
            bookingId: new Types.ObjectId(intent.bookingId),

            liveSessionId: new Types.ObjectId(intent.liveSessionId),

            userId: new Types.ObjectId(intent.userId),

            reservationAttemptId: intent.reservationAttemptId,

            amount: intent.amount,

            currency: intent.currency,

            reservationExpiresAt: intent.reservationExpiresAt,

            receipt: intent.receipt,

            razorpayOrderId: intent.razorpayOrderId,

            paymentId: intent.paymentId
                ? new Types.ObjectId(intent.paymentId)
                : undefined,

            status: intent.status,

            gatewayRequestStartedAt: intent.gatewayRequestStartedAt,

            orderCreatedAt: intent.orderCreatedAt,

            completedAt: intent.completedAt,

            failedAt: intent.failedAt,

            reconciliationRequiredAt: intent.reconciliationRequiredAt,

            failureReason: intent.failureReason,
        };
    }
}