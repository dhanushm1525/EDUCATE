import { UpdateLiveSessionDTO } from "../../dtos/liveSessions/UpdateLiveSessionDTO";

import { LiveSessionResponseDTO } from "../../dtos/liveSessions/LiveSessionResponseDTO";

export interface IUpdateLiveSessionUseCase {
    execute(
        liveSessionId: string,
        teacherId: string,
        dto: UpdateLiveSessionDTO,
    ): Promise<LiveSessionResponseDTO>;
}