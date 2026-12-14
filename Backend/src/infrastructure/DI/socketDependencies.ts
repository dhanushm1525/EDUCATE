import type { Server as HttpServer } from "http";

import { env } from "../config/env";

import { logger } from "../services/logger";

import { jwtService } from "./authDependencies";

import { userRepository } from "./repositoryDependencies";

import { getLiveSessionClassroomAccessUseCase } from "./liveSessionDependencies";

import { createSocketServer } from "../realtime/createSocketServer";

import { LiveSessionClassroomHandler } from "../../presentation/socket/handlers/LiveSessionClassroomHandler";

import { WebRTCSignalingHandler } from "../../presentation/socket/handlers/WebRTCSignalingHandler";

import { EducateSocketServer } from "../../presentation/socket/socketTypes";

// ============================================
// CLASSROOM EVENT HANDLER
// ============================================

const liveSessionClassroomHandler =
  new LiveSessionClassroomHandler(
    getLiveSessionClassroomAccessUseCase,

    logger,
  );

// ============================================
// WEBRTC SIGNALLING HANDLER
// ============================================

const webRTCSignalingHandler =
  new WebRTCSignalingHandler(logger);

// ============================================
// SOCKET SERVER FACTORY
// ============================================

export const createEducateSocketServer = (
  httpServer: HttpServer,
): EducateSocketServer => {
  return createSocketServer(
    httpServer,

    env.clientUrl,

    jwtService,

    userRepository,

    logger,

    (socket) => {
      liveSessionClassroomHandler.register(socket);

      webRTCSignalingHandler.register(socket);
    },
  );
};