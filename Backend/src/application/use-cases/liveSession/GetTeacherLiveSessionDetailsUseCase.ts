import { LiveSessionResponseDTO } from "../../dtos/liveSessions/LiveSessionResponseDTO";

import { IGetTeacherLiveSessionDetailsUseCase } from "../../interfaces/liveSession/IGetTeacherLiveSessionDetailsUseCase";

import { LiveSessionValidationService } from "../../services/LiveSessionValidationService";

import { LiveSessionResponseMapper } from "../../mappers/LiveSessionResponseMapper";

export class GetTeacherLiveSessionDetailsUseCase
    implements IGetTeacherLiveSessionDetailsUseCase {

    constructor(
        private readonly _validationService:
            LiveSessionValidationService,
    ) { }

    async execute(
        liveSessionId: string,
        teacherId: string,
    ): Promise<LiveSessionResponseDTO> {
        const session =
            await this._validationService.getOwnedSession(
                liveSessionId,
                teacherId,
            );

        return LiveSessionResponseMapper.toDTO(
            session,
        );
    }
}