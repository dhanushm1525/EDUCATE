import type { Socket } from "socket.io-client";

import type {
    LiveSessionClassroomRole,
} from "./learnerLiveSession";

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
// CLASSROOM ROOM INPUT
// ============================================

export interface ClassroomRoomInput {
    liveSessionId: string;
}

// ============================================
// CLASSROOM JOIN RESULT
// ============================================

export interface ClassroomJoinResult {
    liveSessionId: string;

    roomId: string;

    title: string;

    startedAt: string;

    participant: ClassroomParticipant;

    participants: ClassroomParticipant[];
}

// ============================================
// CLASSROOM LEAVE RESULT
// ============================================

export interface ClassroomLeaveResult {
    liveSessionId: string;

    left: boolean;
}

// ============================================
// CLASSROOM PARTICIPANT EVENT
// ============================================

export interface ClassroomParticipantEvent {
    liveSessionId: string;

    participant: ClassroomParticipant;
}

// ============================================
// CLASSROOM CLOSED EVENT
// ============================================

export type ClassroomClosedStatus =
    | "completed"
    | "cancelled";

export interface ClassroomClosedEvent {
    liveSessionId: string;

    status: ClassroomClosedStatus;
}

// ============================================
// SOCKET RESPONSE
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

// ============================================
// SOCKET ACKNOWLEDGEMENT
// ============================================

export type SocketAcknowledgement<T> = (
    result: SocketResult<T>,
) => void;

// ============================================
// WEBRTC OFFER
// ============================================

export interface WebRTCOfferSignal {
    type: "offer";

    sdp: string;
}

// ============================================
// WEBRTC ANSWER
// ============================================

export interface WebRTCAnswerSignal {
    type: "answer";

    sdp: string;
}

// ============================================
// WEBRTC ICE CANDIDATE
// ============================================

export interface WebRTCIceCandidate {
    candidate: string;

    sdpMid?: string | null;

    sdpMLineIndex?: number | null;

    usernameFragment?: string | null;
}

export interface WebRTCIceCandidateSignal {
    type: "ice-candidate";

    candidate: WebRTCIceCandidate;
}

// ============================================
// WEBRTC SIGNAL PAYLOAD
// ============================================

export type WebRTCSignalPayload =
    | WebRTCOfferSignal
    | WebRTCAnswerSignal
    | WebRTCIceCandidateSignal;

// ============================================
// WEBRTC SIGNAL INPUT
// ============================================

export interface WebRTCSignalInput {
    liveSessionId: string;

    targetSocketId: string;

    signal: WebRTCSignalPayload;
}

// ============================================
// WEBRTC SIGNAL EVENT
// ============================================

export interface WebRTCSignalEvent {
    liveSessionId: string;

    senderSocketId: string;

    signal: WebRTCSignalPayload;
}

// ============================================
// WEBRTC SIGNAL RESULT
// ============================================

export interface WebRTCSignalResult {
    relayed: boolean;
}

// ============================================
// CLASSROOM CHAT INPUT
// ============================================

export interface ClassroomChatInput {
    liveSessionId: string;

    message: string;
}

// ============================================
// CLASSROOM CHAT MESSAGE
// ============================================

export interface ClassroomChatMessage {
    messageId: string;

    liveSessionId: string;

    sender: ClassroomParticipant;

    message: string;

    sentAt: string;
}

// ============================================
// CLASSROOM CHAT RESULT
// ============================================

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

// ============================================
// CLASSROOM SOCKET
// ============================================

export type ClassroomSocket = Socket<
    ServerToClientEvents,

    ClientToServerEvents
>;