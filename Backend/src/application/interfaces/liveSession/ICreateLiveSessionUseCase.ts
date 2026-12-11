import { CreateLiveSessionDTO } from "../../dtos/liveSessions/CreateLiveSessionDTO";

import { LiveSessionResponseDTO } from "../../dtos/liveSessions/LiveSessionResponseDTO";

export interface ICreateLiveSessionUseCase {
    execute(
        teacherId: string,
        dto: CreateLiveSessionDTO,
    ): Promise<LiveSessionResponseDTO>;
}