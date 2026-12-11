import { LiveSessionBooking } from "../../entities/LiveSessionBooking";

import { LiveSessionBookingStatus } from "../../../shared/enums/LiveSessionBookingStatus";

export interface LiveSessionBookingQuery {
    page: number;

    limit: number;

    status?: LiveSessionBookingStatus;
}

export interface LiveSessionBookingListResult {
    bookings: LiveSessionBooking[];

    total: number;
}

export interface ILiveSessionBookingRepository {
    findById(
        bookingId: string,
    ): Promise<LiveSessionBooking | null>;

    findBySessionAndUser(
        liveSessionId: string,
        userId: string,
    ): Promise<LiveSessionBooking | null>;

    findByPaymentId(
        paymentId: string,
    ): Promise<LiveSessionBooking | null>;

    findByUserId(
        userId: string,
        query: LiveSessionBookingQuery,
    ): Promise<LiveSessionBookingListResult>;

    findBySessionId(
        liveSessionId: string,
        query: LiveSessionBookingQuery,
    ): Promise<LiveSessionBookingListResult>;

    findExpiredReservations(
        now: Date,
        limit: number,
    ): Promise<LiveSessionBooking[]>;

    hasBookingHistory(
        liveSessionId: string,
    ): Promise<boolean>;
}