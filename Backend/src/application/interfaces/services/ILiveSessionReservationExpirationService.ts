export interface ReservationExpirationFailure {
    bookingId: string;

    reservationAttemptId: string;

    message: string;
}

export interface ReservationExpirationBatchResult {
    scanned: number;

    expired: number;

    skipped: number;

    failed: number;

    failures: ReservationExpirationFailure[];
}

export interface ILiveSessionReservationExpirationService {

    processBatch(
        limit: number,
    ): Promise<ReservationExpirationBatchResult>;
}