import { LiveSessionResponseDTO } from "../../dtos/liveSessions/LiveSessionResponseDTO";

export interface IStartLiveSessionUseCase {
  execute(
    liveSessionId: string,
    teacherId: string,
  ): Promise<LiveSessionResponseDTO>;
}