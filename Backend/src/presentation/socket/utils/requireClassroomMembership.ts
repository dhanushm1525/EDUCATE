import {
  EducateSocket,
  ClassroomMembership,
} from "../socketTypes";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

// ============================================
// VALIDATE AUTHENTICATED CLASSROOM MEMBERSHIP
// ============================================

export const requireClassroomMembership = (
  socket: EducateSocket,

  liveSessionId: string,
): ClassroomMembership => {
  // ============================================
  // VALIDATE SOCKET AUTHENTICATION
  // ============================================

  if (
    !socket.connected ||
    socket.data.tokenExpiresAt <= Date.now()
  ) {
    throw new AppError(
      "Socket connection is no longer authorized",

      HttpStatusCode.UNAUTHORIZED,
    );
  }

  // ============================================
  // VALIDATE CLASSROOM MEMBERSHIP
  // ============================================

  const membership =
    socket.data.classroom;

  if (
    !membership ||
    membership.liveSessionId !==
      liveSessionId.toLowerCase() ||
    !socket.rooms.has(membership.roomId)
  ) {
    throw new AppError(
      "Active classroom membership is required",

      HttpStatusCode.FORBIDDEN,
    );
  }

  return membership;
};