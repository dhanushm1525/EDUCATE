import { PublicLiveSessionResponseDTO } from "../../dtos/liveSessions/PublicLiveSessionResponseDTO";

export interface IGetPublishedLiveSessionByIdUseCase {

    execute(
        liveSessionId: string,
    ): Promise<PublicLiveSessionResponseDTO>;
}