import { MyLiveSessionBookingResponseDTO } from "../../dtos/liveSessions/MyLiveSessionBookingResponseDTO";

export interface IGetMyLiveSessionBookingDetailsUseCase {
  execute(
    bookingId: string,

    userId: string,
  ): Promise<MyLiveSessionBookingResponseDTO>;
}
