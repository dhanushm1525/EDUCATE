import { IApproveAdminLiveSessionSettlementUseCase } from "../../interfaces/liveSession/IApproveAdminLiveSessionSettlementUseCase";

import { ILiveSessionSettlementApprovalTransaction } from "../../interfaces/services/ILiveSessionSettlementApprovalTransaction";

import {
    ApproveAdminLiveSessionSettlementDTO,
    AdminLiveSessionSettlementApprovalResponseDTO,
} from "../../dtos/liveSessions/AdminLiveSessionSettlementApprovalDTO";

import { LiveSessionValidationService } from "../../services/LiveSessionValidationService";

import { LiveSessionResponseMapper } from "../../mappers/LiveSessionResponseMapper";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class ApproveAdminLiveSessionSettlementUseCase
    implements IApproveAdminLiveSessionSettlementUseCase {
    constructor(
        private readonly _approvalTransaction: ILiveSessionSettlementApprovalTransaction,

        private readonly _validationService: LiveSessionValidationService,
    ) { }

    async execute(
        liveSessionId: string,

        adminId: string,

        dto: ApproveAdminLiveSessionSettlementDTO,
    ): Promise<AdminLiveSessionSettlementApprovalResponseDTO> {
        // ============================================
        // VALIDATE IDENTITIES
        // ============================================

        this._validationService.validateId(
            liveSessionId,
        );

        this._validationService.validateId(
            adminId,
        );

        // ============================================
        // VALIDATE APPROVAL REASON
        // ============================================

        if (typeof dto.reason !== "string") {
            throw new AppError(
                "Settlement approval reason is required",

                HttpStatusCode.BAD_REQUEST,
            );
        }

        const reason = dto.reason.trim();

        if (!reason || reason.length > 1000) {
            throw new AppError(
                "Settlement approval reason must contain between 1 and 1000 characters",

                HttpStatusCode.BAD_REQUEST,
            );
        }

        // ============================================
        // VALIDATE EXPECTED REVIEW VERSION
        // ============================================

        if (
            typeof dto.expectedUpdatedAt !== "string" ||
            !dto.expectedUpdatedAt.trim()
        ) {
            throw new AppError(
                "Settlement review version is required",

                HttpStatusCode.BAD_REQUEST,
            );
        }

        const expectedUpdatedAt =
            this._validationService.parseDate(
                dto.expectedUpdatedAt,
            );

        // ============================================
        // EXECUTE TRANSACTIONAL APPROVAL
        // ============================================

        const result =
            await this._approvalTransaction.approve({
                liveSessionId:
                    liveSessionId.toLowerCase(),

                adminId:
                    adminId.toLowerCase(),

                reason,

                expectedUpdatedAt,
            });

        // ============================================
        // MAP APPROVAL RESPONSE
        // ============================================

        return {
            liveSession:
                LiveSessionResponseMapper.toDTO(
                    result.liveSession,
                ),

            administrativeReview: {
                reviewedBy:
                    result.liveSession.completionReviewedBy ??
                    null,

                reviewedAt:
                    result.liveSession.completionReviewedAt
                        ?.toISOString() ?? null,

                reason:
                    result.liveSession.completionReviewReason ??
                    null,
            },

            outcome: result.outcome,

            releasedBookingCount:
                result.releasedBookingCount,

            releasedAmount:
                result.releasedAmount,
        };
    }
}