import { ILiveSessionRepository } from "../../../domain/repositories/liveSessionRepositories/ILiveSessionRepository";

import { ILiveSessionStatusPolicy } from "../../../domain/policies/LiveSessionStatusPolicy";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

import { LiveSessionResponseDTO } from "../../dtos/liveSessions/LiveSessionResponseDTO";

import { IPublishLiveSessionUseCase } from "../../interfaces/liveSession/IPublishLiveSessionUseCase";

import { LiveSessionValidationService } from "../../services/LiveSessionValidationService";

import { LiveSessionResponseMapper } from "../../mappers/LiveSessionResponseMapper";

export class PublishLiveSessionUseCase
    implements IPublishLiveSessionUseCase {

    constructor(
        private readonly _liveSessionRepository:
            ILiveSessionRepository,

        private readonly _statusPolicy:
            ILiveSessionStatusPolicy,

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

        if (
            !this._statusPolicy.canPublish(
                session.status,
            )
        ) {
            throw new AppError(
                "Only draft live sessions can be published",
                HttpStatusCode.CONFLICT,
            );
        }

        await this._validationService.validateCategory(
            session.categoryId,
        );

        this._validationService.validateSession(
            session,
        );

        await this._validationService
            .validateNoScheduleConflict(
                session.teacherId,
                session.scheduledStartAt,
                session.scheduledEndAt,
                liveSessionId,
            );

        const publishedAt = new Date();

        this._validationService.validateSession(
            session,
            publishedAt,
        );

        const publishedSession =
            await this._liveSessionRepository.publish(
                liveSessionId,
                session.teacherId,
                publishedAt,
                session.updatedAt,
            );

        if (!publishedSession) {
            throw new AppError(
                "Live session could not be published because its state has changed",
                HttpStatusCode.CONFLICT,
            );
        }

        return LiveSessionResponseMapper.toDTO(
            publishedSession,
        );
    }
}