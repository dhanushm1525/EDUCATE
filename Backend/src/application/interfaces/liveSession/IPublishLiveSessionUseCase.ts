import { LiveSessionResponseDTO } from "../../dtos/liveSessions/LiveSessionResponseDTO";

export interface IPublishLiveSessionUseCase {
    execute(
        liveSessionId: string,
        teacherId: string,
    ): Promise<LiveSessionResponseDTO>;
}