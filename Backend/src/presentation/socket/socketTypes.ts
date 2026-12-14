import type { Server, Socket } from "socket.io";

import { UserRole } from "../../shared/enums/UserRole";

// ============================================
// SOCKET EVENT CONTRACTS
// ============================================

export type ClientToServerEvents =
  Record<never, never>;

export type ServerToClientEvents =
  Record<never, never>;

export type InterServerEvents =
  Record<never, never>;

// ============================================
// AUTHENTICATED SOCKET DATA
// ============================================

export interface AuthenticatedSocketData {
  userId: string;
  role: UserRole;
  tokenExpiresAt: number;
}

// ============================================
// SOCKET TYPES
// ============================================

export type EducateSocketServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  AuthenticatedSocketData
>;

export type EducateSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  AuthenticatedSocketData
>;