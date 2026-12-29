import { LiveSessionBookingStatus } from "../../../shared/enums/LiveSessionBookingStatus";

import { MyLiveSessionBookingResponseDTO } from "./MyLiveSessionBookingResponseDTO";

export interface GetMyLiveSessionBookingsDTO {
  page: number;

  limit: number;

  status?: LiveSessionBookingStatus;
}

export interface MyLiveSessionBookingsResponseDTO {
  bookings: MyLiveSessionBookingResponseDTO[];

  pagination: {
    page: number;

    limit: number;

    total: number;

    totalPages: number;
  };
}
