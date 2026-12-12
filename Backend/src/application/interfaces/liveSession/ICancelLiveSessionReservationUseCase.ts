import { CancelLiveSessionReservationDTO } from "../../dtos/liveSessions/CancelLiveSessionReservationDTO";

export interface ICancelLiveSessionReservationUseCase {

    execute(

        bookingId: string,

        userId: string,

        reservationAttemptId: string,

    ): Promise<CancelLiveSessionReservationDTO>;
}