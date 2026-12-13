export interface CancelLiveSessionBookingInput {

    bookingId: string;

    userId: string;

    reservationAttemptId: string;

    reason: string;
}

export interface CancelLiveSessionBookingResult {

    bookingId: string;

    liveSessionId: string;

    refundId: string;

    alreadyCancelled: boolean;
}

export interface ILiveSessionBookingCancellationTransaction {

    execute(
        input: CancelLiveSessionBookingInput,
    ): Promise<CancelLiveSessionBookingResult>;
}