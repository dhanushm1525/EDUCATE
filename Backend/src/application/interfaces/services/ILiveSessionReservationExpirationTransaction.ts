export interface ExpireLiveSessionReservationInput {

    bookingId: string;

    reservationAttemptId: string;
}

export interface ExpireLiveSessionReservationResult {

    expired: boolean;
}

export interface ILiveSessionReservationExpirationTransaction {

    execute(
        input: ExpireLiveSessionReservationInput,
    ): Promise<ExpireLiveSessionReservationResult>;
}