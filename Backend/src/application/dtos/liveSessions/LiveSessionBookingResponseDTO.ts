import { LiveSessionBookingStatus } from "../../../shared/enums/LiveSessionBookingStatus";

export interface LiveSessionBookingResponseDTO {
    bookingId: string;

    liveSessionId: string;

    reservationAttemptId: string;

    amount: number;

    currency: "INR";

    status: LiveSessionBookingStatus;

    reservationExpiresAt: string | null;

    isReservationExpired: boolean;

    bookedAt: string | null;

    cancelledAt: string | null;

    cancellationReason: string | null;

    refundedAt: string | null;

    createdAt: string;

    updatedAt: string;
}