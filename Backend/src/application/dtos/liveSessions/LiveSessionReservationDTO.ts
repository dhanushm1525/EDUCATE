import { LiveSessionBookingStatus } from "../../../shared/enums/LiveSessionBookingStatus";

export interface LiveSessionReservationDTO {

    bookingId: string;

    liveSessionId: string;

    reservationAttemptId: string;

    amount: number;

    currency: "INR";

    status: LiveSessionBookingStatus.RESERVED;

    reservationExpiresAt: string;

    alreadyReserved: boolean;
}