import { IEndLiveSessionUseCase } from "../../interfaces/liveSession/IEndLiveSessionUseCase";

import { ILiveSessionRepository } from "../../../domain/repositories/liveSessionRepositories/ILiveSessionRepository";

import { ILiveSessionStatusPolicy } from "../../../domain/policies/LiveSessionStatusPolicy";

import { ILiveSessionClassroomNotifier } from "../../interfaces/services/ILiveSessionClassroomNotifier";

import { LiveSessionValidationService } from "../../services/LiveSessionValidationService";

import { LiveSessionResponseDTO } from "../../dtos/liveSessions/LiveSessionResponseDTO";

import { LiveSessionResponseMapper } from "../../mappers/LiveSessionResponseMapper";

import { LiveSessionStatus } from "../../../shared/enums/LiveSessionStatus";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class EndLiveSessionUseCase
    implements IEndLiveSessionUseCase {
    constructor(
        private readonly _liveSessionRepository: ILiveSessionRepository,

        private readonly _statusPolicy: ILiveSessionStatusPolicy,

        private readonly _validationService: LiveSessionValidationService,

        private readonly _classroomNotifier: ILiveSessionClassroomNotifier,
    ) { }

    async execute(
        liveSessionId: string,
        teacherId: string,
    ): Promise<LiveSessionResponseDTO> {
        // ============================================
        // VALIDATE SESSION OWNERSHIP
        // ============================================

        const session =
            await this._validationService.getOwnedSession(
                liveSessionId,
                teacherId,
            );

        // ============================================
        // HANDLE REPEATED END REQUEST
        // ============================================

        if (
            session.status === LiveSessionStatus.COMPLETED &&
            session.startedAt &&
            session.endedAt
        ) {
            await this._classroomNotifier.closeClassroom(
                liveSessionId,

                LiveSessionStatus.COMPLETED,
            );

            return LiveSessionResponseMapper.toDTO(
                session,
            );
        }

        // ============================================
        // VALIDATE SESSION STATUS
        // ============================================

        if (!this._statusPolicy.canEnd(session.status)) {
            throw new AppError(
                "Only ongoing live sessions can be ended",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // VALIDATE SESSION START TIME
        // ============================================

        if (
            !session.startedAt ||
            !Number.isFinite(session.startedAt.getTime()) ||
            session.startedAt.getTime() > Date.now()
        ) {
            throw new AppError(
                "Live session has an invalid start time",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // END SESSION
        // ============================================

        const endedSession =
            await this._liveSessionRepository.end(
                liveSessionId,

                session.teacherId,

                session.updatedAt,
            );

        if (!endedSession) {
            throw new AppError(
                "Live session could not be ended because its state has changed",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // CLOSE ACTIVE CLASSROOM
        // ============================================

        await this._classroomNotifier.closeClassroom(
            liveSessionId,

            LiveSessionStatus.COMPLETED,
        );

        // ============================================
        // MAP RESPONSE
        // ============================================

        return LiveSessionResponseMapper.toDTO(
            endedSession,
        );
    }
}