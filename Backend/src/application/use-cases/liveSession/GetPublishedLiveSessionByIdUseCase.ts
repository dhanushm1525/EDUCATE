import { ILiveSessionRepository } from "../../../domain/repositories/liveSessionRepositories/ILiveSessionRepository";

import { LiveSessionStatus } from "../../../shared/enums/LiveSessionStatus";

import { IGetPublishedLiveSessionByIdUseCase } from "../../interfaces/liveSession/IGetPublishedLiveSessionByIdUseCase";

import { IPublicLiveSessionResponseService } from "../../interfaces/liveSession/IPublicLiveSessionResponseService";

import { PublicLiveSessionResponseDTO } from "../../dtos/liveSessions/PublicLiveSessionResponseDTO";

import { LiveSessionValidationService } from "../../services/LiveSessionValidationService";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetPublishedLiveSessionByIdUseCase
    implements IGetPublishedLiveSessionByIdUseCase {

    constructor(

        private readonly _liveSessionRepository:
            ILiveSessionRepository,

        private readonly _responseService:
            IPublicLiveSessionResponseService,

        private readonly _validationService:
            LiveSessionValidationService,

    ) { }

    async execute(
        liveSessionId: string,
    ): Promise<PublicLiveSessionResponseDTO> {

        this._validationService.validateId(
            liveSessionId,
        );

        const session =
            await this._liveSessionRepository
                .findById(liveSessionId);

        if (
            !session ||
            session.status !==
                LiveSessionStatus.SCHEDULED ||
            session.scheduledStartAt.getTime() <=
                Date.now()
        ) {
            throw new AppError(
                "Live session not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        return this._responseService.toDTO(
            session,
        );
    }
}