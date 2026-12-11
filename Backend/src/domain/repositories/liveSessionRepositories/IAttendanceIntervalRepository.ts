import { AttendanceInterval } from "../../entities/AttendanceInterval";

export interface IAttendanceIntervalRepository {
    findById(
        intervalId: string,
    ): Promise<AttendanceInterval | null>;

    findByConnectionId(
        connectionId: string,
    ): Promise<AttendanceInterval | null>;

    findByAttendanceId(
        attendanceId: string,
    ): Promise<AttendanceInterval[]>;

    findOpenIntervalsByAttendanceId(
        attendanceId: string,
    ): Promise<AttendanceInterval[]>;
}