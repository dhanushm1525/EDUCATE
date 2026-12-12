import { LiveSessionBooking } from "../../../domain/entities/LiveSessionBooking";

export interface CancelLiveSessionReservationInput {

    bookingId: string;

    userId: string;

    reservationAttemptId: string;
}

export interface CancelLiveSessionReservationResult {

    booking: LiveSessionBooking;

    alreadyReleased: boolean;
}

export interface ILiveSessionReservationCancellationTransaction {

    execute(
        input: CancelLiveSessionReservationInput,
    ): Promise<CancelLiveSessionReservationResult>;
}