import { LiveSession } from "../../../domain/entities/LiveSession";

import {
    PublicLiveSessionResponseDTO,
} from "../../dtos/liveSessions/PublicLiveSessionResponseDTO";

export interface IPublicLiveSessionResponseService {

    toDTO(
        session: LiveSession,
    ): Promise<PublicLiveSessionResponseDTO>;

    toDTOList(
        sessions: LiveSession[],
    ): Promise<PublicLiveSessionResponseDTO[]>;
}