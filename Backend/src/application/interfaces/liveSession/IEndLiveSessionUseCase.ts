import { LiveSessionResponseDTO } from "../../dtos/liveSessions/LiveSessionResponseDTO";

export interface IEndLiveSessionUseCase {
  execute(
    liveSessionId: string,
    teacherId: string,
  ): Promise<LiveSessionResponseDTO>;
}