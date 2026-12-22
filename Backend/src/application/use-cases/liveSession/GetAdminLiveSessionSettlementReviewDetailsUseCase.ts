import { ILiveSessionSettlementReviewRepository } from "../../../domain/repositories/liveSessionRepositories/ILiveSessionSettlementReviewRepository";

import { IGetAdminLiveSessionSettlementReviewDetailsUseCase } from "../../interfaces/liveSession/IGetAdminLiveSessionSettlementReviewDetailsUseCase";

import {
    GetAdminLiveSessionSettlementReviewDetailsDTO,
    AdminLiveSessionSettlementReviewDetailsResponseDTO,
} from "../../dtos/liveSessions/AdminLiveSessionSettlementReviewDetailsDTO";

import { AdminLiveSessionSettlementReviewDetailsMapper } from "../../mappers/AdminLiveSessionSettlementReviewDetailsMapper";

import { LiveSessionValidationService } from "../../services/LiveSessionValidationService";

import { LiveSessionStatus } from "../../../shared/enums/LiveSessionStatus";

import { LiveSessionCompletionStatus } from "../../../shared/enums/LiveSessionCompletionStatus";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetAdminLiveSessionSettlementReviewDetailsUseCase
    implements IGetAdminLiveSessionSettlementReviewDetailsUseCase {
    constructor(
        private readonly _reviewRepository: ILiveSessionSettlementReviewRepository,

        private readonly _validationService: LiveSessionValidationService,
    ) { }

    async execute(
        liveSessionId: string,

        dto: GetAdminLiveSessionSettlementReviewDetailsDTO,
    ): Promise<AdminLiveSessionSettlementReviewDetailsResponseDTO> {
        // ============================================
        // VALIDATE LIVE SESSION ID
        // ============================================

        this._validationService.validateId(
            liveSessionId,
        );

        // ============================================
        // VALIDATE BOOKING PAGINATION
        // ============================================

        this._validationService.validatePagination(
            dto.page,

            dto.limit,
        );

        // ============================================
        // RETRIEVE SETTLEMENT REVIEW DETAILS
        // ============================================

        const details =
            await this._reviewRepository.findDetails(
                liveSessionId.toLowerCase(),

                {
                    page: dto.page,

                    limit: dto.limit,
                },
            );

        if (!details) {
            throw new AppError(
                "Live session not found",

                HttpStatusCode.NOT_FOUND,
            );
        }

        // ============================================
        // VALIDATE SESSION LIFECYCLE
        // ============================================

        if (
            details.liveSession.status !==
            LiveSessionStatus.COMPLETED
        ) {
            throw new AppError(
                "Settlement review details are only available for completed live sessions",

                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // VALIDATE COMPLETION EVALUATION STATUS
        // ============================================

        const completionStatus =
            details.liveSession.completionStatus;

        const isReviewable =
            completionStatus ===
            LiveSessionCompletionStatus.REVIEW_REQUIRED ||
            completionStatus ===
            LiveSessionCompletionStatus.VALIDATED ||
            completionStatus ===
            LiveSessionCompletionStatus.REJECTED;

        if (!isReviewable) {
            throw new AppError(
                "Live session completion has not been evaluated yet",

                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // MAP REVIEW DETAILS RESPONSE
        // ============================================

        return AdminLiveSessionSettlementReviewDetailsMapper.toDTO(
            details,

            dto.page,

            dto.limit,
        );
    }
}