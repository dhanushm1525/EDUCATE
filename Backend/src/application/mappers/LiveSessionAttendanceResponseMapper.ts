import { LiveSessionAttendance } from "../../domain/entities/LiveSessionAttendance";

import { User } from "../../domain/entities/User";

import {
    LiveSessionAttendanceResponseDTO,
    LiveSessionAttendanceListResponseDTO,
} from "../dtos/liveSessions/LiveSessionAttendanceDTO";

import { LiveSessionAttendanceListResult } from "../../domain/repositories/liveSessionRepositories/ILiveSessionAttendanceRepository";

export class LiveSessionAttendanceResponseMapper {
    static toDTO(
        attendance: LiveSessionAttendance,
        participant?: User,
    ): LiveSessionAttendanceResponseDTO {
        if (!attendance.attendanceId) {
            throw new Error("Persisted attendance identity is missing");
        }

        const participantName = participant
            ? `${participant.firstName} ${participant.lastName}`.trim()
            : "Unknown participant";

        return {
            attendanceId: attendance.attendanceId,

            userId: attendance.userId,

            participantName,

            firstJoinedAt:
                attendance.firstJoinedAt?.toISOString() ?? null,

            lastLeftAt:
                attendance.lastLeftAt?.toISOString() ?? null,

            totalDurationSeconds: attendance.totalDurationSeconds,
        };
    }

    static toListDTO(
        liveSessionId: string,
        result: LiveSessionAttendanceListResult,
        participants: User[],
        page: number,
        limit: number,
    ): LiveSessionAttendanceListResponseDTO {
        const participantsById = new Map<string, User>();

        for (const participant of participants) {
            if (participant.id) {
                participantsById.set(participant.id, participant);
            }
        }

        return {
            liveSessionId,

            attendance: result.attendance.map((attendance) =>
                this.toDTO(
                    attendance,
                    participantsById.get(attendance.userId),
                ),
            ),

            pagination: {
                page,

                limit,

                total: result.total,

                totalPages: Math.ceil(result.total / limit),
            },
        };
    }
}