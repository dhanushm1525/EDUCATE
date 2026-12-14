import type { Server, Socket } from "socket.io";

import { UserRole } from "../../shared/enums/UserRole";

import type {
    LiveSessionClassroomRole,
} from "../../application/dtos/liveSessions/LiveSessionClassroomAccessDTO";
import type {
    WebRTCSignalInput,
    WebRTCSignalPayload,
} from "../../shared/schema/socket/webRTCSignalSchema";

import type {
    ClassroomClosedStatus,
} from "../../application/interfaces/services/ILiveSessionClassroomNotifier";
import type {
    ClassroomChatInput,
} from "../../shared/schema/socket/classroomChatSchema";

// ============================================
// CLASSROOM PARTICIPANT
// ============================================

export interface ClassroomParticipant {
    socketId: string;

    userId: string;

    displayName: string;

    classroomRole: LiveSessionClassroomRole;
}

// ============================================
// CLASSROOM MEMBERSHIP
// ============================================

export interface ClassroomMembership {
  liveSessionId: string;

  roomId: string;

  attendanceConnectionId: string;

  participant: ClassroomParticipant;
}
// ============================================
// CLASSROOM EVENT PAYLOADS
// ============================================

export interface ClassroomRoomInput {
    liveSessionId: string;
}

export interface ClassroomJoinResult {
    liveSessionId: string;

    roomId: string;

    title: string;

    startedAt: string;

    participant: ClassroomParticipant;

    participants: ClassroomParticipant[];
}

export interface ClassroomLeaveResult {
    liveSessionId: string;

    left: boolean;
}

export interface ClassroomParticipantEvent {
    liveSessionId: string;

    participant: ClassroomParticipant;
}

// ============================================
// SOCKET ACKNOWLEDGEMENT
// ============================================

export type SocketResult<T> =
    | {
        success: true;
        data: T;
    }
    | {
        success: false;
        message: string;
        statusCode: number;
    };

export type SocketAcknowledgement<T> = (
    result: SocketResult<T>,
) => void;


// ============================================
// WEBRTC SIGNALLING CONTRACTS
// ============================================

export interface WebRTCSignalEvent {
    liveSessionId: string;

    senderSocketId: string;

    signal: WebRTCSignalPayload;
}

export interface WebRTCSignalResult {
    relayed: boolean;
}

// ============================================
// CLASSROOM CHAT CONTRACTS
// ============================================

export interface ClassroomChatMessage {
    messageId: string;

    liveSessionId: string;

    sender: ClassroomParticipant;

    message: string;

    sentAt: string;
}

export interface ClassroomChatResult {
    messageId: string;
}

// ============================================
// CLIENT TO SERVER EVENTS
// ============================================

export interface ClientToServerEvents {
    "classroom:join": (
        input: ClassroomRoomInput,

        acknowledgement:
            SocketAcknowledgement<ClassroomJoinResult>,
    ) => void;

    "classroom:leave": (
        input: ClassroomRoomInput,

        acknowledgement:
            SocketAcknowledgement<ClassroomLeaveResult>,
    ) => void;

    "webrtc:signal": (
        input: WebRTCSignalInput,

        acknowledgement:
            SocketAcknowledgement<WebRTCSignalResult>,
    ) => void;

    "classroom:chat:send": (
        input: ClassroomChatInput,

        acknowledgement:
            SocketAcknowledgement<ClassroomChatResult>,
    ) => void;
}
// ============================================
// SERVER TO CLIENT EVENTS
// ============================================

export interface ServerToClientEvents {
    "classroom:participant-joined": (
        event: ClassroomParticipantEvent,
    ) => void;

    "classroom:participant-left": (
        event: ClassroomParticipantEvent,
    ) => void;

    "classroom:closed": (
        event: ClassroomClosedEvent,
    ) => void;

    "webrtc:signal": (
        event: WebRTCSignalEvent,
    ) => void;

    "classroom:chat:message": (
        event: ClassroomChatMessage,
    ) => void;
}

export type InterServerEvents = Record<never, never>;

// ============================================
// AUTHENTICATED SOCKET DATA
// ============================================

export interface AuthenticatedSocketData {
    userId: string;

    role: UserRole;

    tokenExpiresAt: number;

    classroom?: ClassroomMembership;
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

// ============================================
// CLASSROOM LIFECYCLE CONTRACTS
// ============================================

export interface ClassroomClosedEvent {
    liveSessionId: string;

    status: ClassroomClosedStatus;
}

export interface ClassroomJoinAttempt {
    isClosed(): boolean;

    release(): void;
}