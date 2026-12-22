import { LiveSession } from "../entities/LiveSession";

import { LiveSessionAttendance } from "../entities/LiveSessionAttendance";

import { LiveSessionStatus } from "../../shared/enums/LiveSessionStatus";

import { LiveSessionCompletionStatus } from "../../shared/enums/LiveSessionCompletionStatus";

export interface LiveSessionCompletionEvaluation {
  status: LiveSessionCompletionStatus;

  reason: string;

  requiredDurationSeconds: number;

  teacherAttendanceSeconds: number;
}

export class LiveSessionCompletionPolicy {
  private static readonly MINIMUM_COMPLETION_PERCENTAGE = 80;

  // ============================================
  // CALCULATE REQUIRED TEACHING DURATION
  // ============================================

  static getRequiredDurationSeconds(
    durationMinutes: number,
  ): number {
    if (
      !Number.isSafeInteger(durationMinutes) ||
      durationMinutes <= 0 ||
      !Number.isSafeInteger(durationMinutes * 60)
    ) {
      throw new Error(
        "Invalid scheduled session duration",
      );
    }

    return Math.ceil(
      durationMinutes *
      60 *
      (this.MINIMUM_COMPLETION_PERCENTAGE / 100),
    );
  }

  // ============================================
  // EVALUATE SESSION COMPLETION
  // ============================================

  static evaluate(
    session: LiveSession,
    hostAttendance: LiveSessionAttendance | null,
  ): LiveSessionCompletionEvaluation {
    // ============================================
    // VALIDATE SCHEDULED DURATION
    // ============================================

    if (
      !Number.isSafeInteger(
        session.durationMinutes,
      ) ||
      session.durationMinutes <= 0 ||
      !Number.isSafeInteger(
        session.durationMinutes * 60,
      )
    ) {
      return {
        status:
          LiveSessionCompletionStatus.REVIEW_REQUIRED,

        reason: "Invalid scheduled session duration",

        requiredDurationSeconds: 0,

        teacherAttendanceSeconds: 0,
      };
    }

    const requiredDurationSeconds =
      this.getRequiredDurationSeconds(
        session.durationMinutes,
      );

    // ============================================
    // VALIDATE SESSION STATUS
    // ============================================

    if (
      session.status !== LiveSessionStatus.COMPLETED
    ) {
      return {
        status:
          LiveSessionCompletionStatus.NOT_EVALUATED,

        reason: "Live session is not completed",

        requiredDurationSeconds,

        teacherAttendanceSeconds: 0,
      };
    }

    // ============================================
    // VALIDATE SESSION LIFECYCLE TIMESTAMPS
    // ============================================

    if (
      !this.isValidDate(session.startedAt) ||
      !this.isValidDate(session.endedAt) ||
      session.endedAt.getTime() <
      session.startedAt.getTime()
    ) {
      return {
        status:
          LiveSessionCompletionStatus.REVIEW_REQUIRED,

        reason: "Invalid session lifecycle timestamps",

        requiredDurationSeconds,

        teacherAttendanceSeconds: 0,
      };
    }

    // ============================================
    // VALIDATE TEACHER ATTENDANCE IDENTITY
    // ============================================

    if (
      !session.liveSessionId ||
      !hostAttendance ||
      hostAttendance.isHost !== true ||
      hostAttendance.userId !== session.teacherId ||
      hostAttendance.liveSessionId !==
      session.liveSessionId
    ) {
      return {
        status:
          LiveSessionCompletionStatus.REVIEW_REQUIRED,

        reason:
          "Teacher attendance could not be verified",

        requiredDurationSeconds,

        teacherAttendanceSeconds: 0,
      };
    }

    // ============================================
    // VALIDATE ATTENDANCE TIMESTAMPS
    // ============================================

    if (
      !this.isValidDate(
        hostAttendance.firstJoinedAt,
      ) ||
      !this.isValidDate(
        hostAttendance.lastLeftAt,
      ) ||
      hostAttendance.firstJoinedAt.getTime() <
      session.startedAt.getTime() ||
      hostAttendance.lastLeftAt.getTime() >
      session.endedAt.getTime() ||
      hostAttendance.lastLeftAt.getTime() <
      hostAttendance.firstJoinedAt.getTime()
    ) {
      return {
        status:
          LiveSessionCompletionStatus.REVIEW_REQUIRED,

        reason: "Invalid teacher attendance timestamps",

        requiredDurationSeconds,

        teacherAttendanceSeconds: 0,
      };
    }

    // ============================================
    // VALIDATE ATTENDANCE DURATION
    // ============================================

    const teacherAttendanceSeconds =
      hostAttendance.totalDurationSeconds;

    const maximumAttendanceSeconds = Math.floor(
      (
        hostAttendance.lastLeftAt.getTime() -
        hostAttendance.firstJoinedAt.getTime()
      ) / 1000,
    );

    if (
      !Number.isSafeInteger(
        teacherAttendanceSeconds,
      ) ||
      teacherAttendanceSeconds < 0 ||
      teacherAttendanceSeconds >
      maximumAttendanceSeconds
    ) {
      return {
        status:
          LiveSessionCompletionStatus.REVIEW_REQUIRED,

        reason: "Invalid teacher attendance duration",

        requiredDurationSeconds,

        teacherAttendanceSeconds: 0,
      };
    }

    // ============================================
    // CHECK MINIMUM COMPLETION REQUIREMENT
    // ============================================

    if (
      teacherAttendanceSeconds <
      requiredDurationSeconds
    ) {
      return {
        status:
          LiveSessionCompletionStatus.REVIEW_REQUIRED,

        reason:
          "Teacher did not meet the minimum 80% attendance requirement",

        requiredDurationSeconds,

        teacherAttendanceSeconds,
      };
    }

    // ============================================
    // SUCCESSFUL COMPLETION
    // ============================================

    return {
      status:
        LiveSessionCompletionStatus.VALIDATED,

      reason:
        "Teacher met the minimum session duration requirement",

      requiredDurationSeconds,

      teacherAttendanceSeconds,
    };
  }

  // ============================================
  // DATE VALIDATION
  // ============================================

  private static isValidDate(
    value: unknown,
  ): value is Date {
    return (
      value instanceof Date &&
      Number.isFinite(value.getTime())
    );
  }
}