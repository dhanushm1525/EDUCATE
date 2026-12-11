import { LiveSessionBookingResponseDTO } from "../../dtos/liveSessions/LiveSessionBookingResponseDTO";

export interface IGetMyLiveSessionBookingDetailsUseCase {

    execute(
        bookingId: string,
        userId: string,
    ): Promise<LiveSessionBookingResponseDTO>;
}