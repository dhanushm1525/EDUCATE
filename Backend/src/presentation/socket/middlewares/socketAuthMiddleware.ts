import { IJwtService } from "../../../application/interfaces/auth/IJwtService";

import { IUserRepository } from "../../../domain/repositories/userRepositories/IUserRepository";

import { ILogger } from "../../../application/interfaces/services/ILogger";

import { UserStatus } from "../../../shared/enums/UserStatus";

import { UserRole } from "../../../shared/enums/UserRole";

import { socketAuthSchema } from "../../../shared/schema/socket/socketAuthSchema";

import { EducateSocket } from "../socketTypes";

export const socketAuthMiddleware = (
  jwtService: IJwtService,
  userRepository: IUserRepository,
  logger: ILogger,
) => {
  return async (
    socket: EducateSocket,
    next: (error?: Error) => void,
  ): Promise<void> => {
    try {
      // ============================================
      // VALIDATE HANDSHAKE
      // ============================================

      const result = socketAuthSchema.safeParse(
        socket.handshake.auth,
      );

      if (!result.success) {
        next(new Error("Authentication token is required"));
        return;
      }

      // ============================================
      // VERIFY ACCESS TOKEN
      // ============================================

      let payload;

      try {
        payload = jwtService.verifyAccessToken(
          result.data.token,
        );
      } catch {
        next(new Error("Invalid or expired access token"));
        return;
      }

      // ============================================
      // VALIDATE CURRENT USER ACCOUNT
      // ============================================

      const user = await userRepository.findById(
        payload.userId,
      );

      if (
        !user ||
        !user.id ||
        user.status !== UserStatus.ACTIVE ||
        !user.isVerified
      ) {
        next(new Error("Socket connection is not permitted"));
        return;
      }

      // ============================================
      // VALIDATE CURRENT USER ROLE
      // ============================================

      if (
        user.role !== UserRole.STUDENT &&
        user.role !== UserRole.TEACHER
      ) {
        next(new Error("Socket connection is not permitted"));
        return;
      }

      // ============================================
      // RECHECK TOKEN EXPIRATION
      // ============================================

      const tokenExpiresAt = payload.exp * 1000;

      if (tokenExpiresAt <= Date.now()) {
        next(new Error("Access token has expired"));
        return;
      }

      // ============================================
      // ATTACH AUTHENTICATED USER DATA
      // ============================================

      socket.data = {
        userId: user.id,
        role: user.role,
        tokenExpiresAt,
      };

      next();
    } catch {
      logger.error("Socket authentication failed");

      next(new Error("Unable to authenticate socket connection"));
    }
  };
};