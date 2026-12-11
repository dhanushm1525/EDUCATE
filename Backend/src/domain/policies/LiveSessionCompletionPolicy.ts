import { LiveSession } from "../entities/LiveSession";

import { LiveSessionStatus } from "../../shared/enums/LiveSessionStatus";

import { LiveSessionCompletionStatus } from "../../shared/enums/LiveSessionCompletionStatus";

export interface LiveSessionCompletionResult {
    status: LiveSessionCompletionStatus;

    scheduledDurationSeconds: number;

    hostAttendanceSeconds: number;

    attendancePercentage: number;

    reason: string;
}

export class LiveSessionCompletionPolicy {
    static readonly MIN_HOST_ATTENDANCE_PERCENTAGE = 75;

    static evaluate(
        session: LiveSession,
        hostAttendanceSeconds: number,
        attendanceFinalized: boolean,
    ): LiveSessionCompletionResult {
        if (
            session.status !==
            LiveSessionStatus.COMPLETED
        ) {
            throw new Error(
                "Only completed sessions can be evaluated",
            );
        }

        const startedAt = session.startedAt?.getTime();

        const endedAt = session.endedAt?.getTime();

        if (
            startedAt === undefined ||
            endedAt === undefined ||
            !Number.isFinite(startedAt) ||
            !Number.isFinite(endedAt) ||
            endedAt <= startedAt
        ) {
            throw new Error(
                "Invalid actual session duration",
            );
        }

        const scheduledDurationSeconds =
            session.durationMinutes * 60;

        if (
            !Number.isSafeInteger(scheduledDurationSeconds) ||
            scheduledDurationSeconds <= 0
        ) {
            throw new Error(
                "Invalid scheduled session duration",
            );
        }

        const actualDurationSeconds = Math.floor(
            (endedAt - startedAt) / 1000,
        );

        if (
            !Number.isSafeInteger(hostAttendanceSeconds) ||
            hostAttendanceSeconds < 0 ||
            hostAttendanceSeconds > actualDurationSeconds
        ) {
            throw new Error(
                "Invalid host attendance duration",
            );
        }

        const attendancePercentage = Math.min(
            100,
            (
                hostAttendanceSeconds /
                scheduledDurationSeconds
            ) * 100,
        );

        if (!attendanceFinalized) {
            return {
                status:
                    LiveSessionCompletionStatus.REVIEW_REQUIRED,

                scheduledDurationSeconds,

                hostAttendanceSeconds,

                attendancePercentage,

                reason: "Attendance data is not finalized",
            };
        }

        const minimumRequiredSeconds = Math.ceil(
            scheduledDurationSeconds * 0.75,
        );

        if (
            hostAttendanceSeconds <
            minimumRequiredSeconds
        ) {
            return {
                status:
                    LiveSessionCompletionStatus.REVIEW_REQUIRED,

                scheduledDurationSeconds,

                hostAttendanceSeconds,

                attendancePercentage,

                reason:
                    "Host attendance is below the required 75 percent",
            };
        }

        return {
            status:
                LiveSessionCompletionStatus.VALIDATED,

            scheduledDurationSeconds,

            hostAttendanceSeconds,

            attendancePercentage,

            reason: "Minimum host attendance requirement satisfied",
        };
    }

    static canReleaseEarnings(
        session: LiveSession,
    ): boolean {
        return (
            session.status ===
                LiveSessionStatus.COMPLETED &&
            session.completionStatus ===
                LiveSessionCompletionStatus.VALIDATED &&
            !session.earningsReleasedAt
        );
    }
}