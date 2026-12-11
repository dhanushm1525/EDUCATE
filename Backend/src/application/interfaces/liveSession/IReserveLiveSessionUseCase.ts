import { LiveSessionReservationDTO } from "../../dtos/liveSessions/LiveSessionReservationDTO";

export interface IReserveLiveSessionUseCase {

    execute(
        liveSessionId: string,
        userId: string,
    ): Promise<LiveSessionReservationDTO>;
}