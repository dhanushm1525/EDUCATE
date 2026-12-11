import { LiveSessionAttendance } from "../../entities/LiveSessionAttendance";

export interface LiveSessionAttendanceQuery {
    page: number;

    limit: number;

    isHost?: boolean;
}

export interface LiveSessionAttendanceListResult {
    attendance: LiveSessionAttendance[];

    total: number;
}

export interface ILiveSessionAttendanceRepository {
    findById(
        attendanceId: string,
    ): Promise<LiveSessionAttendance | null>;

    findBySessionAndUser(
        liveSessionId: string,
        userId: string,
    ): Promise<LiveSessionAttendance | null>;

    findBySessionId(
        liveSessionId: string,
        query: LiveSessionAttendanceQuery,
    ): Promise<LiveSessionAttendanceListResult>;

    findHostAttendance(
        liveSessionId: string,
    ): Promise<LiveSessionAttendance | null>;
}