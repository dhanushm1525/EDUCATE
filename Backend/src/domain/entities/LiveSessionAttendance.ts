export interface LiveSessionAttendance {
    attendanceId?: string;

    liveSessionId: string;
    userId: string;

    isHost: boolean;

    firstJoinedAt?: Date;
    lastLeftAt?: Date;

    totalDurationSeconds: number;

    createdAt: Date;
    updatedAt: Date;
}