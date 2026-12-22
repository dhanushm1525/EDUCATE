import {
    ILiveSessionRepository,
    AdminLiveSessionQuery,
} from "../../../domain/repositories/liveSessionRepositories/ILiveSessionRepository";

import {
    GetAdminLiveSessionSettlementReviewsDTO,
    AdminLiveSessionSettlementReviewListResponseDTO,
} from "../../dtos/liveSessions/AdminLiveSessionSettlementReviewDTO";

import { IGetAdminLiveSessionSettlementReviewsUseCase } from "../../interfaces/liveSession/IGetAdminLiveSessionSettlementReviewsUseCase";

import { LiveSessionValidationService } from "../../services/LiveSessionValidationService";

import { LiveSessionResponseMapper } from "../../mappers/LiveSessionResponseMapper";

import { LiveSessionStatus } from "../../../shared/enums/LiveSessionStatus";

import { LiveSessionCompletionStatus } from "../../../shared/enums/LiveSessionCompletionStatus";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetAdminLiveSessionSettlementReviewsUseCase
    implements IGetAdminLiveSessionSettlementReviewsUseCase {
    constructor(
        private readonly _liveSessionRepository: ILiveSessionRepository,

        private readonly _validationService: LiveSessionValidationService,
    ) { }

    async execute(
        dto: GetAdminLiveSessionSettlementReviewsDTO,
    ): Promise<AdminLiveSessionSettlementReviewListResponseDTO> {
        // ============================================
        // VALIDATE PAGINATION
        // ============================================

        this._validationService.validatePagination(
            dto.page,
            dto.limit,
        );

        // ============================================
        // VALIDATE TEACHER FILTER
        // ============================================

        if (dto.teacherId !== undefined) {
            this._validationService.validateId(
                dto.teacherId,
            );
        }

        // ============================================
        // VALIDATE CATEGORY FILTER
        // ============================================

        if (dto.categoryId !== undefined) {
            this._validationService.validateId(
                dto.categoryId,
            );
        }

        // ============================================
        // VALIDATE SEARCH
        // ============================================

        const search = dto.search?.trim();

        if (search && search.length > 150) {
            throw new AppError(
                "Search text is too long",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        // ============================================
        // VALIDATE SCHEDULED DATE FILTERS
        // ============================================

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

        // ============================================
        // BUILD ADMIN REVIEW QUERY
        // ============================================

        const query: AdminLiveSessionQuery = {
            page: dto.page,

            limit: dto.limit,

            search: search || undefined,

            teacherId: dto.teacherId?.toLowerCase(),

            categoryId: dto.categoryId?.toLowerCase(),

            scheduledFrom,

            scheduledTo,

            status: LiveSessionStatus.COMPLETED,

            completionStatus:
                LiveSessionCompletionStatus.REVIEW_REQUIRED,
        };

        // ============================================
        // RETRIEVE SESSIONS REQUIRING REVIEW
        // ============================================

        const result =
            await this._liveSessionRepository.findAll(
                query,
            );

        // ============================================
        // MAP PAGINATED RESPONSE
        // ============================================

        return LiveSessionResponseMapper.toListDTO(
            result,

            dto.page,

            dto.limit,
        );
    }
}