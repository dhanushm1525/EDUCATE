import { ILiveSessionRepository } from "../../../domain/repositories/liveSessionRepositories/ILiveSessionRepository";

import { CreateLiveSessionDTO } from "../../dtos/liveSessions/CreateLiveSessionDTO";

import { LiveSessionResponseDTO } from "../../dtos/liveSessions/LiveSessionResponseDTO";

import { ICreateLiveSessionUseCase } from "../../interfaces/liveSession/ICreateLiveSessionUseCase";

import { LiveSessionValidationService } from "../../services/LiveSessionValidationService";

import { LiveSessionCreationMapper } from "../../mappers/LiveSessionCreationMapper";

import { LiveSessionResponseMapper } from "../../mappers/LiveSessionResponseMapper";

export class CreateLiveSessionUseCase
    implements ICreateLiveSessionUseCase {

    constructor(
        private readonly _liveSessionRepository:
            ILiveSessionRepository,

        private readonly _validationService:
            LiveSessionValidationService,
    ) {}

    async execute(
        teacherId: string,
        dto: CreateLiveSessionDTO,
    ): Promise<LiveSessionResponseDTO> {
        this._validationService.validateId(
            teacherId,
        );

        await this._validationService.validateCategory(
            dto.categoryId,
        );

        const now = new Date();

        const scheduledStartAt =
            this._validationService.parseDate(
                dto.scheduledStartAt,
            );

        const scheduledEndAt =
            this._validationService.calculateScheduledEnd(
                scheduledStartAt,
                dto.durationMinutes,
                now,
            );

        const session =
            LiveSessionCreationMapper.toEntity(
                teacherId.toLowerCase(),
                dto,
                scheduledStartAt,
                scheduledEndAt,
                now,
            );

        this._validationService.validateSession(
            session,
            now,
        );

        const createdSession =
            await this._liveSessionRepository.create(
                session,
            );

        return LiveSessionResponseMapper.toDTO(
            createdSession,
        );
    }
}