import { LiveSessionBookingStatus } from "../../../shared/enums/LiveSessionBookingStatus";

import { LiveSessionBookingResponseDTO } from "./LiveSessionBookingResponseDTO";

export interface GetMyLiveSessionBookingsDTO {

    page: number;

    limit: number;

    status?: LiveSessionBookingStatus;
}

export interface MyLiveSessionBookingsResponseDTO {

    bookings: LiveSessionBookingResponseDTO[];

    pagination: {

        page: number;

        limit: number;

        total: number;

        totalPages: number;
    };
}