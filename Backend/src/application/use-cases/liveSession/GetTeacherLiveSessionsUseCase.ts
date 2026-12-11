import {
    ILiveSessionRepository,
    LiveSessionListQuery,
} from "../../../domain/repositories/liveSessionRepositories/ILiveSessionRepository";

import {
    GetTeacherLiveSessionsDTO,
    LiveSessionListResponseDTO,
} from "../../dtos/liveSessions/LiveSessionListDTO";

import { IGetTeacherLiveSessionsUseCase } from "../../interfaces/liveSession/IGetTeacherLiveSessionsUseCase";

import { LiveSessionValidationService } from "../../services/LiveSessionValidationService";

import { LiveSessionResponseMapper } from "../../mappers/LiveSessionResponseMapper";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetTeacherLiveSessionsUseCase
    implements IGetTeacherLiveSessionsUseCase {

    constructor(
        private readonly _liveSessionRepository:
            ILiveSessionRepository,

        private readonly _validationService:
            LiveSessionValidationService,
    ) { }

    async execute(
        teacherId: string,
        dto: GetTeacherLiveSessionsDTO,
    ): Promise<LiveSessionListResponseDTO> {
        this._validationService.validateId(
            teacherId,
        );

        this._validationService.validatePagination(
            dto.page,
            dto.limit,
        );

        if (dto.categoryId !== undefined) {
            this._validationService.validateId(
                dto.categoryId,
            );
        }

        const search = dto.search?.trim();

        if (search && search.length > 150) {
            throw new AppError(
                "Search text is too long",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const scheduledFrom =
            dto.scheduledFrom !== undefined
                ? this._validationService.parseDate(
                    dto.scheduledFrom,
                )
                : undefined;

        const scheduledTo =
            dto.scheduledTo !== undefined
                ? this._validationService.parseDate(
                    dto.scheduledTo,
                )
                : undefined;

        if (
            scheduledFrom &&
            scheduledTo &&
            scheduledFrom.getTime() >
            scheduledTo.getTime()
        ) {
            throw new AppError(
                "Invalid scheduled date range",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const query: LiveSessionListQuery = {
            page: dto.page,

            limit: dto.limit,

            search: search || undefined,

            categoryId:
                dto.categoryId?.toLowerCase(),

            status: dto.status,

            completionStatus: dto.completionStatus,

            scheduledFrom,

            scheduledTo,
        };

        const result =
            await this._liveSessionRepository
                .findByTeacherId(
                    teacherId.toLowerCase(),
                    query,
                );

        return LiveSessionResponseMapper.toListDTO(
            result,
            dto.page,
            dto.limit,
        );
    }
}