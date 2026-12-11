import { LiveSessionBooking } from "../../../domain/entities/LiveSessionBooking";

export interface ReserveLiveSessionInput {

    liveSessionId: string;

    userId: string;
}

export interface ReserveLiveSessionResult {

    booking: LiveSessionBooking;

    alreadyReserved: boolean;
}

export interface ILiveSessionReservationTransaction {

    execute(
        input: ReserveLiveSessionInput,
    ): Promise<ReserveLiveSessionResult>;
}