import { LiveSessionBooking } from "../../../domain/entities/LiveSessionBooking";

import { MyLiveSessionBookingResponseDTO } from "../../dtos/liveSessions/MyLiveSessionBookingResponseDTO";

export interface ILiveSessionBookingResponseService {
    toDTO(
        booking: LiveSessionBooking,
    ): Promise<MyLiveSessionBookingResponseDTO>;

    toDTOList(
        bookings: LiveSessionBooking[],
    ): Promise<MyLiveSessionBookingResponseDTO[]>;
}