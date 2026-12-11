export interface AttendanceInterval {
    intervalId?: string;

    attendanceId: string;

    connectionId: string;

    joinedAt: Date;
    leftAt?: Date;

    durationSeconds?: number;

    createdAt: Date;
    updatedAt: Date;
}