import { IGetTeacherLiveSessionAttendanceUseCase } from "../../interfaces/liveSession/IGetTeacherLiveSessionAttendanceUseCase";

import {
    GetTeacherLiveSessionAttendanceDTO,
    LiveSessionAttendanceListResponseDTO,
} from "../../dtos/liveSessions/LiveSessionAttendanceDTO";

import { ILiveSessionAttendanceRepository } from "../../../domain/repositories/liveSessionRepositories/ILiveSessionAttendanceRepository";

import { IUserRepository } from "../../../domain/repositories/userRepositories/IUserRepository";

import { LiveSessionValidationService } from "../../services/LiveSessionValidationService";

import { LiveSessionAttendanceResponseMapper } from "../../mappers/LiveSessionAttendanceResponseMapper";

export class GetTeacherLiveSessionAttendanceUseCase
    implements IGetTeacherLiveSessionAttendanceUseCase {
    constructor(
        private readonly _attendanceRepository: ILiveSessionAttendanceRepository,

        private readonly _userRepository: IUserRepository,

        private readonly _validationService: LiveSessionValidationService,
    ) { }

    async execute(
        liveSessionId: string,
        teacherId: string,
        dto: GetTeacherLiveSessionAttendanceDTO,
    ): Promise<LiveSessionAttendanceListResponseDTO> {
        // ============================================
        // VALIDATE PAGINATION
        // ============================================

        this._validationService.validatePagination(
            dto.page,
            dto.limit,
        );

        // ============================================
        // VALIDATE LIVE SESSION OWNERSHIP
        // ============================================

        await this._validationService.getOwnedSession(
            liveSessionId,
            teacherId,
        );

        const normalizedSessionId = liveSessionId.toLowerCase();

        // ============================================
        // RETRIEVE LEARNER ATTENDANCE
        // ============================================

        const result = await this._attendanceRepository.findBySessionId(
            normalizedSessionId,
            {
                page: dto.page,

                limit: dto.limit,

                isHost: false,
            },
        );

        // ============================================
        // RETRIEVE PARTICIPANT IDENTITIES
        // ============================================

        const participantIds = [
            ...new Set(
                result.attendance.map(
                    (attendance) => attendance.userId,
                ),
            ),
        ];

        const participants =
            participantIds.length > 0
                ? await this._userRepository.findByIds(participantIds)
                : [];

        // ============================================
        // MAP ATTENDANCE RESPONSE
        // ============================================

        return LiveSessionAttendanceResponseMapper.toListDTO(
            normalizedSessionId,
            result,
            participants,
            dto.page,
            dto.limit,
        );
    }
}