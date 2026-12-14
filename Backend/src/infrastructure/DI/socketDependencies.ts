import type { Server as HttpServer } from "http";

import { env } from "../config/env";

import { logger } from "../services/logger";

import { jwtService } from "./authDependencies";

import { userRepository } from "./repositoryDependencies";

import { createSocketServer } from "../realtime/createSocketServer";

import { EducateSocketServer } from "../../presentation/socket/socketTypes";

export const createEducateSocketServer = (
  httpServer: HttpServer,
): EducateSocketServer => {
  return createSocketServer(
    httpServer,
    env.clientUrl,
    jwtService,
    userRepository,
    logger,
  );
};