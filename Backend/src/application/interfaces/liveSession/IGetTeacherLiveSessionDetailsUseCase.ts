import { LiveSessionResponseDTO } from "../../dtos/liveSessions/LiveSessionResponseDTO";

export interface IGetTeacherLiveSessionDetailsUseCase {
    execute(
        liveSessionId: string,
        teacherId: string,
    ): Promise<LiveSessionResponseDTO>;
}