import { randomUUID } from "node:crypto";

import { IGetLiveSessionClassroomAccessUseCase } from "../../../application/interfaces/liveSession/IGetLiveSessionClassroomAccessUseCase";
import { ILiveSessionAttendanceTransaction } from "../../../application/interfaces/services/ILiveSessionAttendanceTransaction";
import { ILogger } from "../../../application/interfaces/services/ILogger";

import { classroomSocketSchema } from "../../../shared/schema/socket/classroomSocketSchema";
import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

import {
  EducateSocket,
  ClassroomParticipant,
  ClassroomMembership,
  ClassroomJoinResult,
  ClassroomLeaveResult,
  SocketAcknowledgement,
  ClassroomJoinAttempt,
} from "../socketTypes";

export class LiveSessionClassroomHandler {
  private readonly _pendingOperations = new Set<Promise<void>>();

  constructor(
    private readonly _classroomAccessUseCase: IGetLiveSessionClassroomAccessUseCase,
    private readonly _logger: ILogger,
    private readonly _beginJoin: (
      liveSessionId: string,
    ) => ClassroomJoinAttempt,
    private readonly _attendanceTransaction: ILiveSessionAttendanceTransaction,
  ) {}

  // ============================================
  // REGISTER CLASSROOM EVENT HANDLERS
  // ============================================

  register(socket: EducateSocket): void {
    let operationInProgress = false;

    const executeOperation = async <T>(
      acknowledgement: SocketAcknowledgement<T>,
      operation: () => Promise<T>,
    ): Promise<void> => {
      if (typeof acknowledgement !== "function") {
        return;
      }

      if (operationInProgress) {
        acknowledgement({
          success: false,
          message: "A classroom operation is already in progress",
          statusCode: HttpStatusCode.CONFLICT,
        });

        return;
      }

      operationInProgress = true;

      try {
        this.ensureActiveConnection(socket);

        const result = await operation();

        acknowledgement({
          success: true,
          data: result,
        });
      } catch (error: unknown) {
        if (
          error instanceof AppError &&
          error.isOperational &&
          error.statusCode >= 400 &&
          error.statusCode < 500
        ) {
          acknowledgement({
            success: false,
            message: error.message,
            statusCode: error.statusCode,
          });

          return;
        }

        this._logger.error("Classroom socket operation failed", {
          socketId: socket.id,
          userId: socket.data.userId,
          error:
            error instanceof Error
              ? error.message
              : "Unknown classroom operation error",
        });

        acknowledgement({
          success: false,
          message: "Unable to complete classroom operation",
          statusCode: HttpStatusCode.INTERNAL_SERVER_ERROR,
        });
      } finally {
        operationInProgress = false;
      }
    };

    // ============================================
    // JOIN CLASSROOM EVENT
    // ============================================

    socket.on("classroom:join", (input, acknowledgement) => {
      this.trackOperation(
        executeOperation(acknowledgement, () =>
          this.joinClassroom(socket, input),
        ),
      );
    });

    // ============================================
    // LEAVE CLASSROOM EVENT
    // ============================================

    socket.on("classroom:leave", (input, acknowledgement) => {
      this.trackOperation(
        executeOperation(acknowledgement, () =>
          this.leaveClassroom(socket, input),
        ),
      );
    });

    // ============================================
    // SOCKET DISCONNECTION
    // ============================================

    socket.on("disconnecting", () => {
      const membership = socket.data.classroom;

      if (!membership) {
        return;
      }

      const leftAt = new Date();

      delete socket.data.classroom;

      this.trackOperation(
        this.recordAttendanceLeave(membership, leftAt),
      );

      this.notifyParticipantLeft(socket, membership);
    });
  }

  // ============================================
  // JOIN CLASSROOM
  // ============================================

  private async joinClassroom(
    socket: EducateSocket,
    input: unknown,
  ): Promise<ClassroomJoinResult> {
    const liveSessionId = this.validateInput(input);

    const existingMembership = socket.data.classroom;

    if (
      existingMembership &&
      existingMembership.liveSessionId !== liveSessionId
    ) {
      throw new AppError(
        "Leave your current classroom before joining another",
        HttpStatusCode.CONFLICT,
      );
    }

    const joinAttempt = this._beginJoin(liveSessionId);

    try {
      this.ensureClassroomOpen(joinAttempt);

      // ============================================
      // VALIDATE CLASSROOM ACCESS
      // ============================================

      let access;

      try {
        access = await this._classroomAccessUseCase.execute(
          liveSessionId,
          socket.data.userId,
        );
      } catch (error: unknown) {
        if (socket.data.classroom?.liveSessionId === liveSessionId) {
          await this.leaveCurrentClassroom(socket);
        }

        throw error;
      }

      this.ensureActiveConnection(socket);
      this.ensureClassroomOpen(joinAttempt);

      const participant: ClassroomParticipant = {
        socketId: socket.id,
        userId: access.userId,
        displayName: access.displayName,
        classroomRole: access.classroomRole,
      };

      // ============================================
      // HANDLE DUPLICATE JOIN
      // ============================================

      const currentMembership = socket.data.classroom;

      if (
        currentMembership &&
        currentMembership.roomId === access.roomId &&
        socket.rooms.has(access.roomId)
      ) {
        currentMembership.participant = participant;

        return {
          liveSessionId: access.liveSessionId,
          roomId: access.roomId,
          title: access.title,
          startedAt: access.startedAt,
          participant,
          participants: this.getRoomParticipants(
            socket,
            access.roomId,
          ),
        };
      }

      // ============================================
      // CLEAN UP STALE MEMBERSHIP
      // ============================================

      if (currentMembership) {
        await this.leaveCurrentClassroom(socket);
      }

      this.ensureActiveConnection(socket);
      this.ensureClassroomOpen(joinAttempt);

      // ============================================
      // CREATE NEW MEMBERSHIP
      // ============================================

      const membership: ClassroomMembership = {
        liveSessionId: access.liveSessionId,
        roomId: access.roomId,
        attendanceConnectionId: randomUUID(),
        participant,
      };

      let attendanceWriteAttempted = false;

      let disconnectedAt: Date | undefined;

      const captureDisconnection = (): void => {
        disconnectedAt = new Date();
      };

      socket.once("disconnecting", captureDisconnection);

      try {
        // ============================================
        // JOIN AUTHORIZED CLASSROOM
        // ============================================

        await socket.join(access.roomId);

        this.ensureActiveConnection(socket);
        this.ensureClassroomOpen(joinAttempt);

        if (!socket.rooms.has(access.roomId)) {
          throw new AppError(
            "Classroom membership is no longer available",
            HttpStatusCode.CONFLICT,
          );
        }

        // ============================================
        // RECORD ATTENDANCE
        // ============================================

        attendanceWriteAttempted = true;

        await this._attendanceTransaction.recordJoin({
          liveSessionId: membership.liveSessionId,
          userId: participant.userId,
          connectionId: membership.attendanceConnectionId,
          joinedAt: new Date(),
        });

        // ============================================
        // RECHECK AFTER ATTENDANCE RECORDING
        // ============================================

        this.ensureActiveConnection(socket);
        this.ensureClassroomOpen(joinAttempt);

        if (!socket.rooms.has(access.roomId)) {
          throw new AppError(
            "Classroom membership is no longer available",
            HttpStatusCode.CONFLICT,
          );
        }

        // Publish membership only after attendance is recorded.

        socket.data.classroom = membership;
      } catch (error: unknown) {
        // Close any attendance interval created by an interrupted join.

        if (attendanceWriteAttempted) {
          await this.recordAttendanceLeave(
            membership,
            disconnectedAt ?? new Date(),
          );
        }

        try {
          await socket.leave(access.roomId);
        } catch {
          // Ensure an incomplete join cannot retain room access.

          socket.disconnect(true);
        }

        throw error;
      } finally {
        socket.off("disconnecting", captureDisconnection);
      }

      // ============================================
      // NOTIFY EXISTING PARTICIPANTS
      // ============================================

      const participants = this.getRoomParticipants(
        socket,
        access.roomId,
      );

      socket.to(access.roomId).emit("classroom:participant-joined", {
        liveSessionId: access.liveSessionId,
        participant,
      });

      this._logger.info("Participant joined live classroom", {
        liveSessionId: access.liveSessionId,
        userId: participant.userId,
        socketId: socket.id,
        classroomRole: participant.classroomRole,
      });

      return {
        liveSessionId: access.liveSessionId,
        roomId: access.roomId,
        title: access.title,
        startedAt: access.startedAt,
        participant,
        participants,
      };
    } finally {
      joinAttempt.release();
    }
  }

  // ============================================
  // LEAVE CLASSROOM
  // ============================================

  private async leaveClassroom(
    socket: EducateSocket,
    input: unknown,
  ): Promise<ClassroomLeaveResult> {
    const liveSessionId = this.validateInput(input);

    const membership = socket.data.classroom;

    if (!membership) {
      return {
        liveSessionId,
        left: false,
      };
    }

    if (membership.liveSessionId !== liveSessionId) {
      throw new AppError(
        "You are not a member of this classroom",
        HttpStatusCode.FORBIDDEN,
      );
    }

    await this.leaveCurrentClassroom(socket);

    return {
      liveSessionId,
      left: true,
    };
  }

  // ============================================
  // REMOVE CURRENT CLASSROOM MEMBERSHIP
  // ============================================

  private async leaveCurrentClassroom(
    socket: EducateSocket,
  ): Promise<void> {
    const membership = socket.data.classroom;

    if (!membership) {
      return;
    }

    await socket.leave(membership.roomId);

    // Disconnection or classroom closure may already
    // have taken responsibility for this membership.

    if (socket.data.classroom !== membership) {
      return;
    }

    const leftAt = new Date();

    delete socket.data.classroom;

    const attendanceOperation = this.recordAttendanceLeave(
      membership,
      leftAt,
    );

    try {
      this.notifyParticipantLeft(socket, membership);
    } finally {
      await attendanceOperation;
    }
  }

  // ============================================
  // FINALIZE ATTENDANCE
  // ============================================

  private async recordAttendanceLeave(
    membership: ClassroomMembership,
    leftAt: Date,
  ): Promise<void> {
    try {
      await this._attendanceTransaction.recordLeave({
        connectionId: membership.attendanceConnectionId,
        leftAt,
      });
    } catch (error: unknown) {
      this._logger.error("Unable to finalize classroom attendance", {
        liveSessionId: membership.liveSessionId,
        userId: membership.participant.userId,
        connectionId: membership.attendanceConnectionId,
        error:
          error instanceof Error
            ? error.message
            : "Unknown attendance error",
      });
    }
  }

  // ============================================
  // NOTIFY REMAINING PARTICIPANTS
  // ============================================

  private notifyParticipantLeft(
    socket: EducateSocket,
    membership: ClassroomMembership,
  ): void {
    socket.to(membership.roomId).emit("classroom:participant-left", {
      liveSessionId: membership.liveSessionId,
      participant: membership.participant,
    });

    this._logger.info("Participant left live classroom", {
      liveSessionId: membership.liveSessionId,
      userId: membership.participant.userId,
      socketId: socket.id,
    });
  }

  // ============================================
  // RETRIEVE CURRENT ROOM PARTICIPANTS
  // ============================================

  private getRoomParticipants(
    socket: EducateSocket,
    roomId: string,
  ): ClassroomParticipant[] {
    const roomSocketIds = socket.nsp.adapter.rooms.get(roomId);

    if (!roomSocketIds) {
      return [];
    }

    const participants: ClassroomParticipant[] = [];

    for (const socketId of roomSocketIds) {
      const memberSocket = socket.nsp.sockets.get(socketId);

      const membership = memberSocket?.data.classroom;

      if (membership && membership.roomId === roomId) {
        participants.push(membership.participant);
      }
    }

    return participants;
  }

  // ============================================
  // TRACK PENDING CLASSROOM OPERATIONS
  // ============================================

  private trackOperation(operation: Promise<void>): void {
    this._pendingOperations.add(operation);

    void operation.then(
      () => {
        this._pendingOperations.delete(operation);
      },
      (error: unknown) => {
        this._pendingOperations.delete(operation);

        this._logger.error("Unhandled classroom operation failure", {
          error:
            error instanceof Error
              ? error.message
              : "Unknown classroom operation error",
        });
      },
    );
  }

  async waitForPendingOperations(): Promise<void> {
    while (this._pendingOperations.size > 0) {
      await Promise.allSettled([...this._pendingOperations]);
    }
  }

  // ============================================
  // VALIDATE CLASSROOM EVENT INPUT
  // ============================================

  private validateInput(input: unknown): string {
    const result = classroomSocketSchema.safeParse(input);

    if (!result.success) {
      throw new AppError(
        "Invalid classroom request",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    return result.data.liveSessionId.toLowerCase();
  }

  // ============================================
  // VALIDATE ACTIVE CONNECTION
  // ============================================

  private ensureActiveConnection(socket: EducateSocket): void {
    if (
      !socket.connected ||
      socket.data.tokenExpiresAt <= Date.now()
    ) {
      throw new AppError(
        "Socket connection is no longer authorized",
        HttpStatusCode.UNAUTHORIZED,
      );
    }
  }

  // ============================================
  // VALIDATE CLASSROOM LIFECYCLE
  // ============================================

  private ensureClassroomOpen(
    joinAttempt: ClassroomJoinAttempt,
  ): void {
    if (joinAttempt.isClosed()) {
      throw new AppError(
        "This classroom is no longer live",
        HttpStatusCode.CONFLICT,
      );
    }
  }
}