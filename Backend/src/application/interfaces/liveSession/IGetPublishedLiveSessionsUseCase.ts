import { GetPublishedLiveSessionsDTO } from "../../dtos/liveSessions/GetPublishedLiveSessionsDTO";

import { PublicLiveSessionListResponseDTO } from "../../dtos/liveSessions/PublicLiveSessionResponseDTO";

export interface IGetPublishedLiveSessionsUseCase {

    execute(
        dto: GetPublishedLiveSessionsDTO,
    ): Promise<PublicLiveSessionListResponseDTO>;
}