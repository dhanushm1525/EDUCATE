import { LiveSessionBooking } from "../../domain/entities/LiveSessionBooking";

import { LiveSessionBookingPolicy } from "../../domain/policies/LiveSessionBookingPolicy";

import { LiveSessionBookingResponseDTO } from "../dtos/liveSessions/LiveSessionBookingResponseDTO";

export class LiveSessionBookingResponseMapper {

    static toDTO(
        booking: LiveSessionBooking,
        now: Date = new Date(),
    ): LiveSessionBookingResponseDTO {

        if (!booking.bookingId) {

            throw new Error(
                "Booking identity is missing",
            );
        }

        return {

            bookingId:
                booking.bookingId,

            liveSessionId:
                booking.liveSessionId,

            reservationAttemptId:
                booking.reservationAttemptId,

            amount:
                booking.amount,

            currency:
                booking.currency,

            status:
                booking.status,

            reservationExpiresAt:
                booking.reservationExpiresAt
                    ?.toISOString() ?? null,

            isReservationExpired:
                LiveSessionBookingPolicy
                    .isReservationExpired(
                        booking,
                        now,
                    ),

            bookedAt:
                booking.bookedAt
                    ?.toISOString() ?? null,

            cancelledAt:
                booking.cancelledAt
                    ?.toISOString() ?? null,

            cancellationReason:
                booking.cancellationReason ?? null,

            refundedAt:
                booking.refundedAt
                    ?.toISOString() ?? null,

            createdAt:
                booking.createdAt.toISOString(),

            updatedAt:
                booking.updatedAt.toISOString(),
        };
    }

    static toDTOList(
        bookings: LiveSessionBooking[],
    ): LiveSessionBookingResponseDTO[] {

        const now = new Date();

        return bookings.map(
            (booking) =>
                this.toDTO(
                    booking,
                    now,
                ),
        );
    }
}