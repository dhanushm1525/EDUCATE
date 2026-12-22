import mongoose, { ClientSession } from "mongoose";

import {
  ILiveSessionAttendanceTransaction,
  RecordLiveSessionJoinInput,
  RecordLiveSessionLeaveInput,
} from "../../application/interfaces/services/ILiveSessionAttendanceTransaction";

import { LiveSessionAttendancePolicy } from "../../domain/policies/LiveSessionAttendancePolicy";

import {
  LiveSessionModel,
  LiveSessionDocument,
} from "../database/models/LiveSessionModel";

import { LiveSessionAttendanceModel } from "../database/models/LiveSessionAttendanceModel";

import { AttendanceIntervalModel } from "../database/models/AttendanceIntervalModel";

import { LiveSessionStatus } from "../../shared/enums/LiveSessionStatus";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";
import { AppError } from "../../shared/errors/AppError";

export class MongoLiveSessionAttendanceTransaction
  implements ILiveSessionAttendanceTransaction {
  private static readonly MAX_JOIN_ATTEMPTS = 3;

  // ============================================
  // RECORD CLASSROOM JOIN
  // ============================================

  async recordJoin(
    input: RecordLiveSessionJoinInput,
  ): Promise<void> {
    this.validateJoinInput(input);

    for (
      let attempt = 1;
      attempt <=
      MongoLiveSessionAttendanceTransaction.MAX_JOIN_ATTEMPTS;
      attempt++
    ) {
      try {
        await this.executeTransaction(
          async (session) => {
            await this.recordJoinWithinTransaction(
              input,
              session,
            );
          },
        );

        return;
      } catch (error: unknown) {
        if (
          !this.isDuplicateKeyError(error) ||
          attempt ===
          MongoLiveSessionAttendanceTransaction.MAX_JOIN_ATTEMPTS
        ) {
          throw error;
        }
      }
    }
  }

  // ============================================
  // RECORD JOIN WITHIN TRANSACTION
  // ============================================

  private async recordJoinWithinTransaction(
    input: RecordLiveSessionJoinInput,
    session: ClientSession,
  ): Promise<void> {
    const liveSession =
      await LiveSessionModel.findById(
        input.liveSessionId,
      ).session(session);

    if (!liveSession) {
      throw new AppError(
        "Live session not found",
        HttpStatusCode.NOT_FOUND,
      );
    }

    if (
      liveSession.status !==
      LiveSessionStatus.LIVE ||
      !liveSession.startedAt
    ) {
      throw new AppError(
        "Live session is not active",
        HttpStatusCode.CONFLICT,
      );
    }

    if (
      !this.isValidDate(liveSession.startedAt) ||
      !this.isValidDate(liveSession.updatedAt)
    ) {
      throw new AppError(
        "Live session lifecycle timestamps are invalid",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // SYNCHRONIZE WITH SESSION LIFECYCLE
    // ============================================

    await this.lockActiveSession(
      liveSession,
      session,
    );

    const joinedAt = new Date(
      Math.max(
        input.joinedAt.getTime(),
        liveSession.startedAt.getTime(),
      ),
    );

    const isHost =
      liveSession.teacherId.toString() ===
      input.userId;

    // ============================================
    // FIND EXISTING ATTENDANCE SUMMARY
    // ============================================

    let attendance =
      await LiveSessionAttendanceModel.findOne({
        liveSessionId: input.liveSessionId,
        userId: input.userId,
      }).session(session);

    // ============================================
    // CHECK DUPLICATE CONNECTION
    // ============================================

    const existingInterval =
      await AttendanceIntervalModel.findOne({
        connectionId: input.connectionId,
      }).session(session);

    if (existingInterval) {
      if (
        !attendance ||
        existingInterval.attendanceId.toString() !==
        attendance._id.toString()
      ) {
        throw new AppError(
          "Attendance connection identity conflict",
          HttpStatusCode.CONFLICT,
        );
      }

      if (existingInterval.leftAt) {
        throw new AppError(
          "Attendance connection has already been closed",
          HttpStatusCode.CONFLICT,
        );
      }

      return;
    }

    // ============================================
    // CREATE ATTENDANCE SUMMARY
    // ============================================

    if (!attendance) {
      attendance =
        new LiveSessionAttendanceModel({
          liveSessionId: input.liveSessionId,

          userId: input.userId,

          isHost,

          firstJoinedAt: joinedAt,

          totalDurationSeconds: 0,
        });

      await attendance.save({ session });
    } else {
      if (attendance.isHost !== isHost) {
        throw new AppError(
          "Attendance role does not match classroom role",
          HttpStatusCode.INTERNAL_SERVER_ERROR,
        );
      }

      if (
        !attendance.firstJoinedAt ||
        joinedAt.getTime() <
        attendance.firstJoinedAt.getTime()
      ) {
        attendance.firstJoinedAt = joinedAt;

        await attendance.save({ session });
      }
    }

    // ============================================
    // CREATE ATTENDANCE INTERVAL
    // ============================================

    const interval =
      new AttendanceIntervalModel({
        attendanceId: attendance._id,

        connectionId: input.connectionId,

        joinedAt,
      });

    await interval.save({ session });
  }

  // ============================================
  // RECORD CLASSROOM LEAVE
  // ============================================

  async recordLeave(
    input: RecordLiveSessionLeaveInput,
  ): Promise<void> {
    this.validateLeaveInput(input);

    await this.executeTransaction(
      async (session) => {
        await this.recordLeaveWithinTransaction(
          input,
          session,
        );
      },
    );
  }

  // ============================================
  // RECORD LEAVE WITHIN TRANSACTION
  // ============================================

  private async recordLeaveWithinTransaction(
    input: RecordLiveSessionLeaveInput,
    session: ClientSession,
  ): Promise<void> {
    const interval =
      await AttendanceIntervalModel.findOne({
        connectionId: input.connectionId,
      }).session(session);

    // Repeated leave requests must not change
    // existing attendance records.

    if (!interval || interval.leftAt) {
      return;
    }

    const attendance =
      await LiveSessionAttendanceModel.findById(
        interval.attendanceId,
      ).session(session);

    if (!attendance) {
      throw new AppError(
        "Attendance summary not found",
        HttpStatusCode.INTERNAL_SERVER_ERROR,
      );
    }

    const liveSession =
      await LiveSessionModel.findById(
        attendance.liveSessionId,
      ).session(session);

    if (!liveSession) {
      throw new AppError(
        "Attendance live session not found",
        HttpStatusCode.INTERNAL_SERVER_ERROR,
      );
    }

    // ============================================
    // SYNCHRONIZE ACTIVE SESSION ATTENDANCE
    // ============================================

    if (
      liveSession.status ===
      LiveSessionStatus.LIVE
    ) {
      await this.lockActiveSession(
        liveSession,
        session,
      );
    }

    // ============================================
    // VALIDATE ATTENDANCE TIMESTAMPS
    // ============================================

    if (
      !this.isValidDate(interval.joinedAt) ||
      (liveSession.endedAt != null &&
        !this.isValidDate(liveSession.endedAt)) ||
      (liveSession.cancelledAt != null &&
        !this.isValidDate(
          liveSession.cancelledAt,
        ))
    ) {
      throw new AppError(
        "Invalid attendance lifecycle timestamps",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // DETERMINE ACTUAL LEAVING TIME
    // ============================================

    let leftAtMilliseconds =
      input.leftAt.getTime();

    if (liveSession.endedAt) {
      leftAtMilliseconds = Math.min(
        leftAtMilliseconds,

        liveSession.endedAt.getTime(),
      );
    }

    if (liveSession.cancelledAt) {
      leftAtMilliseconds = Math.min(
        leftAtMilliseconds,

        liveSession.cancelledAt.getTime(),
      );
    }

    const leftAt = new Date(
      Math.max(
        interval.joinedAt.getTime(),

        leftAtMilliseconds,
      ),
    );

    // ============================================
    // CLOSE ATTENDANCE INTERVAL
    // ============================================

    interval.leftAt = leftAt;

    interval.durationSeconds =
      LiveSessionAttendancePolicy
        .calculateIntervalDuration(
          interval.joinedAt,

          leftAt,
        );

    await interval.save({ session });

    // ============================================
    // RETRIEVE ALL CLOSED INTERVALS
    // ============================================

    const closedIntervals =
      await AttendanceIntervalModel.find({
        attendanceId: attendance._id,

        leftAt: {
          $type: "date",
        },
      })
        .sort({
          joinedAt: 1,
        })
        .session(session);

    // ============================================
    // CALCULATE TOTAL ATTENDANCE
    // ============================================

    const totalDurationSeconds =
      LiveSessionAttendancePolicy
        .calculateTotalDuration(
          closedIntervals,
        );

    const lastLeftAt = new Date(
      Math.max(
        attendance.lastLeftAt?.getTime() ??
        leftAt.getTime(),

        leftAt.getTime(),
      ),
    );

    // ============================================
    // UPDATE ATTENDANCE SUMMARY
    // ============================================

    const result =
      await LiveSessionAttendanceModel.updateOne(
        {
          _id: attendance._id,
        },
        {
          $set: {
            totalDurationSeconds,

            lastLeftAt,
          },
        },
        {
          session,

          runValidators: true,
        },
      );

    if (result.matchedCount !== 1) {
      throw new AppError(
        "Unable to update attendance summary",
        HttpStatusCode.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // ============================================
  // SYNCHRONIZE ACTIVE SESSION LIFECYCLE
  // ============================================

  private async lockActiveSession(
    liveSession: LiveSessionDocument,
    session: ClientSession,
  ): Promise<void> {
    if (
      liveSession.status !==
      LiveSessionStatus.LIVE ||
      !this.isValidDate(liveSession.updatedAt)
    ) {
      throw new AppError(
        "Live session cannot accept attendance updates",
        HttpStatusCode.CONFLICT,
      );
    }

    // Make attendance operations participate in
    // the same document-level write conflict
    // mechanism as session completion.

    const nextUpdatedAt = new Date(
      Math.max(
        Date.now(),

        liveSession.updatedAt.getTime() + 1,
      ),
    );

    const updatedSession =
      await LiveSessionModel.findOneAndUpdate(
        {
          _id: liveSession._id,

          status: LiveSessionStatus.LIVE,

          updatedAt: liveSession.updatedAt,

          endedAt: {
            $exists: false,
          },
        },
        {
          $set: {
            updatedAt: nextUpdatedAt,
          },
        },
        {
          new: true,

          session,

          runValidators: true,

          timestamps: false,
        },
      );

    if (!updatedSession) {
      throw new AppError(
        "Live session state changed during attendance recording",
        HttpStatusCode.CONFLICT,
      );
    }
  }

  // ============================================
  // EXECUTE DATABASE TRANSACTION
  // ============================================

  private async executeTransaction(
    operation: (
      session: ClientSession,
    ) => Promise<void>,
  ): Promise<void> {
    const session =
      await mongoose.startSession();

    try {
      await session.withTransaction(
        async () => {
          await operation(session);
        },
        {
          readConcern: {
            level: "snapshot",
          },

          writeConcern: {
            w: "majority",
          },

          readPreference: "primary",
        },
      );
    } finally {
      await session.endSession();
    }
  }

  // ============================================
  // VALIDATE JOIN INPUT
  // ============================================

  private validateJoinInput(
    input: RecordLiveSessionJoinInput,
  ): void {
    if (
      !mongoose.isObjectIdOrHexString(
        input.liveSessionId,
      ) ||
      !mongoose.isObjectIdOrHexString(
        input.userId,
      ) ||
      typeof input.connectionId !== "string" ||
      !input.connectionId.trim() ||
      !this.isValidDate(input.joinedAt)
    ) {
      throw new AppError(
        "Invalid attendance join information",
        HttpStatusCode.BAD_REQUEST,
      );
    }
  }

  // ============================================
  // VALIDATE LEAVE INPUT
  // ============================================

  private validateLeaveInput(
    input: RecordLiveSessionLeaveInput,
  ): void {
    if (
      typeof input.connectionId !== "string" ||
      !input.connectionId.trim() ||
      !this.isValidDate(input.leftAt)
    ) {
      throw new AppError(
        "Invalid attendance leave information",
        HttpStatusCode.BAD_REQUEST,
      );
    }
  }

  // ============================================
  // VALIDATE DATE
  // ============================================

  private isValidDate(
    value: unknown,
  ): value is Date {
    return (
      value instanceof Date &&
      Number.isFinite(value.getTime())
    );
  }

  // ============================================
  // DUPLICATE KEY ERROR DETECTION
  // ============================================

  private isDuplicateKeyError(
    error: unknown,
  ): boolean {
    return (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    );
  }
}