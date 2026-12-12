import { LiveSessionBooking } from "../../domain/entities/LiveSessionBooking";

import { LiveSessionBookingDocument } from "../database/models/LiveSessionBookingModel";

export class LiveSessionBookingPersistenceMapper {

    static toDomain(
        document: LiveSessionBookingDocument,
    ): LiveSessionBooking {

        return {
            bookingId: document._id.toString(),

            liveSessionId:
                document.liveSessionId.toString(),

            userId: document.userId.toString(),

            reservationAttemptId:
                document.reservationAttemptId,

            checkoutIntentId:
                document.checkoutIntentId?.toString(),

            paymentId:
                document.paymentId?.toString(),

            amount: document.amount,

            currency: document.currency,

            status: document.status,

            reservationExpiresAt:
                document.reservationExpiresAt,

            bookedAt: document.bookedAt,

            cancelledAt: document.cancelledAt,

            cancellationReason:
                document.cancellationReason,

            cancelledBy:
                document.cancelledBy?.toString(),

            refundedAt: document.refundedAt,

            createdAt: document.createdAt,

            updatedAt: document.updatedAt,
        };
    }

    static toPersistence(
        booking: LiveSessionBooking,
    ) {

        return {
            liveSessionId: booking.liveSessionId,

            userId: booking.userId,

            reservationAttemptId:
                booking.reservationAttemptId,

            checkoutIntentId:
                booking.checkoutIntentId,

            paymentId: booking.paymentId,

            amount: booking.amount,

            currency: booking.currency,

            status: booking.status,

            reservationExpiresAt:
                booking.reservationExpiresAt,

            bookedAt: booking.bookedAt,

            cancelledAt: booking.cancelledAt,

            cancellationReason:
                booking.cancellationReason,

            cancelledBy: booking.cancelledBy,

            refundedAt: booking.refundedAt,
        };
    }
}