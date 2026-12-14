import { ILogger } from "../../../application/interfaces/services/ILogger";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

import { webRTCSignalSchema } from "../../../shared/schema/socket/webRTCSignalSchema";

import {
  EducateSocket,
  ClassroomMembership,
  WebRTCSignalResult,
} from "../socketTypes";

import { requireClassroomMembership } from "../utils/requireClassroomMembership";

export class WebRTCSignalingHandler {
  private static readonly RATE_LIMIT_WINDOW_MS = 10_000;

  private static readonly MAX_SIGNALS_PER_WINDOW = 600;

  constructor(
    private readonly _logger: ILogger,
  ) { }

  // ============================================
  // REGISTER WEBRTC EVENT HANDLER
  // ============================================

  register(socket: EducateSocket): void {
    let windowStartedAt = Date.now();

    let signalCount = 0;

    socket.on(
      "webrtc:signal",
      (input, acknowledgement) => {
        if (typeof acknowledgement !== "function") {
          return;
        }

        try {
          // ============================================
          // BASIC SIGNALLING RATE LIMIT
          // ============================================

          const now = Date.now();

          if (
            now - windowStartedAt >=
            WebRTCSignalingHandler.RATE_LIMIT_WINDOW_MS
          ) {
            windowStartedAt = now;

            signalCount = 0;
          }

          signalCount += 1;

          if (
            signalCount >
            WebRTCSignalingHandler.MAX_SIGNALS_PER_WINDOW
          ) {
            throw new AppError(
              "Too many signalling requests",
              HttpStatusCode.TOO_MANY_REQUESTS,
            );
          }

          // ============================================
          // RELAY SIGNAL
          // ============================================

          const result = this.relaySignal(
            socket,
            input,
          );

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

          this._logger.error(
            "WebRTC signalling operation failed",
            {
              socketId: socket.id,

              userId: socket.data.userId,
            },
          );

          acknowledgement({
            success: false,

            message: "Unable to relay WebRTC signal",

            statusCode:
              HttpStatusCode.INTERNAL_SERVER_ERROR,
          });
        }
      },
    );
  }

  // ============================================
  // RELAY WEBRTC SIGNAL
  // ============================================

  private relaySignal(
    socket: EducateSocket,
    input: unknown,
  ): WebRTCSignalResult {
    // ============================================
    // VALIDATE REQUEST PAYLOAD
    // ============================================

    const result = webRTCSignalSchema.safeParse(
      input,
    );

    if (!result.success) {
      throw new AppError(
        "Invalid WebRTC signal",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    const {
      liveSessionId,
      targetSocketId,
      signal,
    } = result.data;

    const normalizedSessionId =
      liveSessionId.toLowerCase();

    // ============================================
    // VALIDATE SENDER
    // ============================================

    const senderMembership =
      requireClassroomMembership(
        socket,
        normalizedSessionId,
      );

    // ============================================
    // PREVENT SELF-SIGNALLING
    // ============================================

    if (targetSocketId === socket.id) {
      throw new AppError(
        "Cannot send a WebRTC signal to yourself",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    // ============================================
    // FIND TARGET SOCKET
    // ============================================

    const targetSocket =
      socket.nsp.sockets.get(targetSocketId);

    if (!targetSocket) {
      throw new AppError(
        "Target participant is unavailable",
        HttpStatusCode.NOT_FOUND,
      );
    }

    // ============================================
    // VALIDATE TARGET CLASSROOM MEMBERSHIP
    // ============================================

    const targetMembership =
  requireClassroomMembership(
    targetSocket,
    normalizedSessionId,
  );

    if (
      senderMembership.roomId !==
      targetMembership.roomId
    ) {
      throw new AppError(
        "Participants must belong to the same classroom",
        HttpStatusCode.FORBIDDEN,
      );
    }

    // ============================================
    // VALIDATE SIGNALLING DIRECTION
    // ============================================

    this.validateSignalDirection(
      senderMembership,

      targetMembership,

      signal.type,
    );

    // ============================================
    // FORWARD SIGNAL TO TARGET PARTICIPANT
    // ============================================

    targetSocket.emit(
      "webrtc:signal",
      {
        liveSessionId: normalizedSessionId,

        senderSocketId: socket.id,

        signal,
      },
    );

    return {
      relayed: true,
    };
  }

  // ============================================
  // VALIDATE CLASSROOM MEMBERSHIP
  // ============================================

  // private validateClassroomMembership(
  //   socket: EducateSocket,

  //   liveSessionId: string,
  // ): ClassroomMembership {
  //   if (
  //     !socket.connected ||
  //     socket.data.tokenExpiresAt <= Date.now()
  //   ) {
  //     throw new AppError(
  //       "Socket connection is no longer authorized",
  //       HttpStatusCode.UNAUTHORIZED,
  //     );
  //   }

  //   const membership =
  //     socket.data.classroom;

  //   if (
  //     !membership ||
  //     membership.liveSessionId !== liveSessionId ||
  //     !socket.rooms.has(membership.roomId)
  //   ) {
  //     throw new AppError(
  //       "Active classroom membership is required",
  //       HttpStatusCode.FORBIDDEN,
  //     );
  //   }

  //   return membership;
  // }

  // ============================================
  // VALIDATE SIGNALLING DIRECTION
  // ============================================

  private validateSignalDirection(
    sender: ClassroomMembership,

    target: ClassroomMembership,

    signalType: "offer" | "answer" | "ice-candidate",
  ): void {
    const senderRole =
      sender.participant.classroomRole;

    const targetRole =
      target.participant.classroomRole;

    // ============================================
    // REQUIRE HOST-TO-PARTICIPANT CONNECTION
    // ============================================

    const validPeerConnection =
      (
        senderRole === "host" &&
        targetRole === "participant"
      ) ||
      (
        senderRole === "participant" &&
        targetRole === "host"
      );

    if (!validPeerConnection) {
      throw new AppError(
        "WebRTC connections must be between the host and a participant",
        HttpStatusCode.FORBIDDEN,
      );
    }

    // ============================================
    // ONLY HOST CAN INITIATE AN OFFER
    // ============================================

    if (
      signalType === "offer" &&
      senderRole !== "host"
    ) {
      throw new AppError(
        "Only the classroom host can initiate a WebRTC offer",
        HttpStatusCode.FORBIDDEN,
      );
    }

    // ============================================
    // ONLY PARTICIPANTS CAN RETURN AN ANSWER
    // ============================================

    if (
      signalType === "answer" &&
      senderRole !== "participant"
    ) {
      throw new AppError(
        "Only classroom participants can send a WebRTC answer",
        HttpStatusCode.FORBIDDEN,
      );
    }
  }
}