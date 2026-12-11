import { ReserveLiveSessionResult } from "../interfaces/services/ILiveSessionReservationTransaction";

import { LiveSessionReservationDTO } from "../dtos/liveSessions/LiveSessionReservationDTO";

import { LiveSessionBookingStatus } from "../../shared/enums/LiveSessionBookingStatus";

export class LiveSessionReservationMapper {

    static toDTO(
        result: ReserveLiveSessionResult,
    ): LiveSessionReservationDTO {

        const {
            booking,
            alreadyReserved,
        } = result;

        if (!booking.bookingId) {

            throw new Error(
                "Reservation booking ID is missing",
            );
        }

        if (!booking.reservationAttemptId) {

            throw new Error(
                "Reservation attempt ID is missing",
            );
        }

        if (
            booking.status !==
            LiveSessionBookingStatus.RESERVED
        ) {

            throw new Error(
                "Cannot map an inactive reservation",
            );
        }

        if (
            !booking.reservationExpiresAt ||
            !Number.isFinite(
                booking.reservationExpiresAt.getTime(),
            )
        ) {

            throw new Error(
                "Reservation expiration is invalid",
            );
        }

        return {

            bookingId: booking.bookingId,

            liveSessionId: booking.liveSessionId,

            reservationAttemptId:
                booking.reservationAttemptId,

            amount: booking.amount,

            currency: booking.currency,

            status: booking.status,

            reservationExpiresAt:
                booking.reservationExpiresAt.toISOString(),

            alreadyReserved,
        };
    }
}