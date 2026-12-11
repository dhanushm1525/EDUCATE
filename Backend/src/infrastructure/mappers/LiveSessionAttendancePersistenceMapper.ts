import { LiveSessionAttendance } from "../../domain/entities/LiveSessionAttendance";

import { LiveSessionAttendanceDocument } from "../database/models/LiveSessionAttendanceModel";

export class LiveSessionAttendancePersistenceMapper {
    static toDomain(
        document: LiveSessionAttendanceDocument,
    ): LiveSessionAttendance {
        return {
            attendanceId: document._id.toString(),

            liveSessionId:
                document.liveSessionId.toString(),

            userId: document.userId.toString(),

            isHost: document.isHost,

            firstJoinedAt: document.firstJoinedAt,

            lastLeftAt: document.lastLeftAt,

            totalDurationSeconds:
                document.totalDurationSeconds,

            createdAt: document.createdAt,

            updatedAt: document.updatedAt,
        };
    }

    static toPersistence(
        attendance: LiveSessionAttendance,
    ) {
        return {
            liveSessionId: attendance.liveSessionId,

            userId: attendance.userId,

            isHost: attendance.isHost,

            firstJoinedAt: attendance.firstJoinedAt,

            lastLeftAt: attendance.lastLeftAt,

            totalDurationSeconds:
                attendance.totalDurationSeconds,
        };
    }
}