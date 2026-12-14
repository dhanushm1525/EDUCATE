import { LiveSessionClassroomAccessDTO } from "../../dtos/liveSessions/LiveSessionClassroomAccessDTO";

export interface IGetLiveSessionClassroomAccessUseCase {
  execute(
    liveSessionId: string,
    userId: string,
  ): Promise<LiveSessionClassroomAccessDTO>;
}