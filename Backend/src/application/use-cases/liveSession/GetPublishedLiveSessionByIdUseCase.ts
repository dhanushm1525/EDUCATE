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

        // ============================================
        // VALIDATE SESSION ID
        // ============================================

        this._validationService.validateId(
            liveSessionId,
        );

        // ============================================
        // FIND LIVE SESSION
        // ============================================

        const session =
            await this._liveSessionRepository
                .findById(
                    liveSessionId.toLowerCase(),
                );

        // ============================================
        // VALIDATE PUBLIC VISIBILITY
        // ============================================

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

        // ============================================
        // VALIDATE CATEGORY ELIGIBILITY
        // ============================================

        const isCategoryActive =
            await this._validationService
                .isCategoryActive(
                    session.categoryId,
                );

        if (!isCategoryActive) {

            throw new AppError(
                "Live session not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        // ============================================
        // BUILD PUBLIC RESPONSE
        // ============================================

        return this._responseService.toDTO(
            session,
        );
    }
}