import { AttendanceInterval } from "../../domain/entities/AttendanceInterval";

import { AttendanceIntervalDocument } from "../database/models/AttendanceIntervalModel";

export class AttendanceIntervalPersistenceMapper {
    static toDomain(
        document: AttendanceIntervalDocument,
    ): AttendanceInterval {
        return {
            intervalId: document._id.toString(),

            attendanceId:
                document.attendanceId.toString(),

            connectionId: document.connectionId,

            joinedAt: document.joinedAt,

            leftAt: document.leftAt,

            durationSeconds:
                document.durationSeconds,

            createdAt: document.createdAt,

            updatedAt: document.updatedAt,
        };
    }

    static toPersistence(
        interval: AttendanceInterval,
    ) {
        return {
            attendanceId: interval.attendanceId,

            connectionId: interval.connectionId,

            joinedAt: interval.joinedAt,

            leftAt: interval.leftAt,

            durationSeconds:
                interval.durationSeconds,
        };
    }
}