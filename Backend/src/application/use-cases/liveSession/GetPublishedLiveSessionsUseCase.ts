import { ILiveSessionRepository } from "../../../domain/repositories/liveSessionRepositories/ILiveSessionRepository";

import { IGetPublishedLiveSessionsUseCase } from "../../interfaces/liveSession/IGetPublishedLiveSessionsUseCase";

import { IPublicLiveSessionResponseService } from "../../interfaces/liveSession/IPublicLiveSessionResponseService";

import { GetPublishedLiveSessionsDTO } from "../../dtos/liveSessions/GetPublishedLiveSessionsDTO";

import { PublicLiveSessionListResponseDTO } from "../../dtos/liveSessions/PublicLiveSessionResponseDTO";

import { GetPublishedLiveSessionsMapper } from "../../mappers/GetPublishedLiveSessionsMapper";

import { LiveSessionValidationService } from "../../services/LiveSessionValidationService";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetPublishedLiveSessionsUseCase
    implements IGetPublishedLiveSessionsUseCase {

    constructor(

        private readonly _liveSessionRepository:
            ILiveSessionRepository,

        private readonly _responseService:
            IPublicLiveSessionResponseService,

        private readonly _validationService:
            LiveSessionValidationService,

    ) { }

    async execute(
        dto: GetPublishedLiveSessionsDTO,
    ): Promise<PublicLiveSessionListResponseDTO> {

        this._validationService.validatePagination(
            dto.page,
            dto.limit,
        );

        if (dto.categoryId !== undefined) {

            this._validationService.validateId(
                dto.categoryId,
            );
        }

        if (
            dto.search !== undefined &&
            dto.search.trim().length > 150
        ) {
            throw new AppError(
                "Search cannot exceed 150 characters",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            dto.language !== undefined &&
            dto.language.trim().length > 50
        ) {
            throw new AppError(
                "Language cannot exceed 50 characters",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        this.validatePriceRange(
            dto.minPrice,
            dto.maxPrice,
        );

        if (dto.scheduledFrom !== undefined) {

            this._validationService.parseDate(
                dto.scheduledFrom,
            );
        }

        if (dto.scheduledTo !== undefined) {

            this._validationService.parseDate(
                dto.scheduledTo,
            );
        }

        const query =
            GetPublishedLiveSessionsMapper
                .toQuery(dto);

        if (
            query.scheduledFrom &&
            query.scheduledTo &&
            query.scheduledFrom.getTime() >
            query.scheduledTo.getTime()
        ) {
            throw new AppError(
                "Scheduled from date cannot exceed scheduled to date",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const result =
            await this._liveSessionRepository
                .findPublishedUpcoming(
                    query,
                    new Date(),
                );

        const sessions =
            await this._responseService.toDTOList(
                result.sessions,
            );

        return {
            sessions,

            pagination: {
                page: query.page,

                limit: query.limit,

                total: result.total,

                totalPages:
                    Math.ceil(
                        result.total / query.limit,
                    ),
            },
        };
    }

    private validatePriceRange(
        minPrice?: number,
        maxPrice?: number,
    ): void {

        if (
            minPrice !== undefined &&
            (
                !Number.isSafeInteger(minPrice) ||
                minPrice < 0
            )
        ) {
            throw new AppError(
                "Minimum price must be a non-negative integer",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            maxPrice !== undefined &&
            (
                !Number.isSafeInteger(maxPrice) ||
                maxPrice < 0
            )
        ) {
            throw new AppError(
                "Maximum price must be a non-negative integer",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            minPrice !== undefined &&
            maxPrice !== undefined &&
            minPrice > maxPrice
        ) {
            throw new AppError(
                "Minimum price cannot exceed maximum price",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }
}