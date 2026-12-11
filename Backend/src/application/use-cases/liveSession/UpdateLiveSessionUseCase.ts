import { ILiveSessionRepository } from "../../../domain/repositories/liveSessionRepositories/ILiveSessionRepository";

import { ILiveSessionBookingRepository } from "../../../domain/repositories/liveSessionRepositories/ILiveSessionBookingRepository";

import { ILiveSessionStatusPolicy } from "../../../domain/policies/LiveSessionStatusPolicy";

import { LiveSessionStatus } from "../../../shared/enums/LiveSessionStatus";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

import { AppError } from "../../../shared/errors/AppError";

import { UpdateLiveSessionDTO } from "../../dtos/liveSessions/UpdateLiveSessionDTO";

import { LiveSessionResponseDTO } from "../../dtos/liveSessions/LiveSessionResponseDTO";

import { IUpdateLiveSessionUseCase } from "../../interfaces/liveSession/IUpdateLiveSessionUseCase";

import { LiveSessionValidationService } from "../../services/LiveSessionValidationService";

import { LiveSessionUpdateMapper } from "../../mappers/LiveSessionUpdateMapper";

import { LiveSessionResponseMapper } from "../../mappers/LiveSessionResponseMapper";

export class UpdateLiveSessionUseCase
    implements IUpdateLiveSessionUseCase {

    constructor(
        private readonly _liveSessionRepository:
            ILiveSessionRepository,

        private readonly _bookingRepository:
            ILiveSessionBookingRepository,

        private readonly _statusPolicy:
            ILiveSessionStatusPolicy,

        private readonly _validationService:
            LiveSessionValidationService,
    ) { }

    async execute(
        liveSessionId: string,
        teacherId: string,
        dto: UpdateLiveSessionDTO,
    ): Promise<LiveSessionResponseDTO> {
        const session =
            await this._validationService.getOwnedSession(
                liveSessionId,
                teacherId,
            );

        if (!this._statusPolicy.canEdit(session)) {
            throw new AppError(
                "This live session cannot be edited",
                HttpStatusCode.CONFLICT,
            );
        }

        const hasBookingHistory =
            await this._bookingRepository.hasBookingHistory(
                liveSessionId,
            );

        if (hasBookingHistory) {
            throw new AppError(
                "Sessions with booking history cannot be edited",
                HttpStatusCode.CONFLICT,
            );
        }

        const updates =
            LiveSessionUpdateMapper.toEntityUpdate(dto);

        if (updates.categoryId !== undefined) {
            await this._validationService.validateCategory(
                updates.categoryId,
            );
        }

        const now = new Date();

        if (
            dto.scheduledStartAt !== undefined ||
            dto.durationMinutes !== undefined
        ) {
            const scheduledStartAt =
                dto.scheduledStartAt !== undefined
                    ? this._validationService.parseDate(
                        dto.scheduledStartAt,
                    )
                    : session.scheduledStartAt;

            const durationMinutes =
                dto.durationMinutes ??
                session.durationMinutes;

            updates.scheduledStartAt =
                scheduledStartAt;

            updates.durationMinutes =
                durationMinutes;

            updates.scheduledEndAt =
                this._validationService.calculateScheduledEnd(
                    scheduledStartAt,
                    durationMinutes,
                    now,
                );
        }

        if (Object.keys(updates).length === 0) {
            throw new AppError(
                "No editable fields were provided",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const candidateSession =
            LiveSessionUpdateMapper.toUpdatedEntity(
                session,
                updates,
            );

        this._validationService.validateSession(
            candidateSession,
            now,
        );

        if (
            session.status ===
            LiveSessionStatus.SCHEDULED
        ) {
            await this._validationService.validateCategory(
                candidateSession.categoryId,
            );

            await this._validationService
                .validateNoScheduleConflict(
                    session.teacherId,
                    candidateSession.scheduledStartAt,
                    candidateSession.scheduledEndAt,
                    liveSessionId,
                );
        }

        const savedSession =
            await this._liveSessionRepository
                .updateEditableDetails(
                    liveSessionId,
                    session.teacherId,
                    updates,
                    session.updatedAt,
                );

        if (!savedSession) {
            throw new AppError(
                "Session details have changed or the session is no longer editable",
                HttpStatusCode.CONFLICT,
            );
        }

        return LiveSessionResponseMapper.toDTO(
            savedSession,
        );
    }
}