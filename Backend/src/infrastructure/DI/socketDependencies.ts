import type { Server as HttpServer } from "http";

import { env } from "../config/env";
import { logger } from "../services/logger";

import { jwtService } from "./authDependencies";
import { userRepository } from "./repositoryDependencies";

import { getLiveSessionClassroomAccessUseCase } from "./liveSessionDependencies";

import {
  liveSessionClassroomNotifier,
  liveSessionAttendanceTransaction,
} from "./classroomLifecycleDependencies";

import { createSocketServer } from "../realtime/createSocketServer";

import { LiveSessionClassroomHandler } from "../../presentation/socket/handlers/LiveSessionClassroomHandler";
import { WebRTCSignalingHandler } from "../../presentation/socket/handlers/WebRTCSignalingHandler";
import { ClassroomChatHandler } from "../../presentation/socket/handlers/ClassroomChatHandler";

import { EducateSocketServer } from "../../presentation/socket/socketTypes";

// ============================================
// CLASSROOM EVENT HANDLER
// ============================================

const liveSessionClassroomHandler =
  new LiveSessionClassroomHandler(
    getLiveSessionClassroomAccessUseCase,
    logger,
    (liveSessionId) =>
      liveSessionClassroomNotifier.beginJoin(liveSessionId),
    liveSessionAttendanceTransaction,
  );

// ============================================
// WEBRTC SIGNALLING HANDLER
// ============================================

const webRTCSignalingHandler =
  new WebRTCSignalingHandler(logger);

// ============================================
// CLASSROOM CHAT HANDLER
// ============================================

const classroomChatHandler =
  new ClassroomChatHandler(logger);

// ============================================
// SOCKET SERVER FACTORY
// ============================================

export const createEducateSocketServer = (
  httpServer: HttpServer,
): EducateSocketServer => {
  const io = createSocketServer(
    httpServer,
    env.clientUrl,
    jwtService,
    userRepository,
    logger,
    (socket) => {
      liveSessionClassroomHandler.register(socket);

      webRTCSignalingHandler.register(socket);

      classroomChatHandler.register(socket);
    },
  );

  // ============================================
  // BIND CLASSROOM LIFECYCLE NOTIFIER
  // ============================================

  liveSessionClassroomNotifier.bind(io);

  return io;
};

// ============================================
// WAIT FOR PENDING CLASSROOM OPERATIONS
// ============================================

export const waitForPendingClassroomOperations =
  async (): Promise<void> => {
    await liveSessionClassroomHandler.waitForPendingOperations();
  };