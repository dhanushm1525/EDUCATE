import { useEffect, useState } from "react";

import { createClassroomSocket } from "../services/classroomSocket.service";

import { useAuthStore } from "../store/authStore";

import type { LiveSessionClassroomAccess } from "../types/learnerLiveSession";

import type {
    ClassroomSocket,
    ClassroomParticipant,
    ClassroomParticipantEvent,
    ClassroomClosedStatus,
    WebRTCSignalEvent,
} from "../types/classroomSocket";

const JOIN_TIMEOUT_MS = 15_000;

const MAX_PENDING_SIGNALS = 512;

type SignalListener = (
    event: WebRTCSignalEvent,
) => void;

// ============================================
// CLASSROOM CONNECTION STATE
// ============================================

export interface JoinedClassroomConnection {
    status: "joined";

    socket: ClassroomSocket;

    participant: ClassroomParticipant;

    participants: ClassroomParticipant[];

    subscribeToSignals: (
        listener: SignalListener,
    ) => () => void;
}

export type ClassroomConnectionState =
    | {
        status: "connecting" | "joining";
    }
    | JoinedClassroomConnection
    | {
        status: "error" | "disconnected";

        message: string;
    }
    | {
        status: "closed";

        closedStatus: ClassroomClosedStatus;
    };

// ============================================
// CLASSROOM SOCKET HOOK
// ============================================

export function useClassroomSocket(
    access: LiveSessionClassroomAccess,
): ClassroomConnectionState {
    const [state, setState] =
        useState<ClassroomConnectionState>({
            status: "connecting",
        });

    useEffect(() => {
        let socket: ClassroomSocket | null = null;

        let isActive = true;

        let isTerminal = false;

        let currentParticipant: ClassroomParticipant | null =
            null;

        const participantMap =
            new Map<string, ClassroomParticipant>();

        const pendingParticipantChanges =
            new Map<string, ClassroomParticipant | null>();

        const pendingSignals: WebRTCSignalEvent[] = [];

        let signalListener: SignalListener | null = null;

        // ============================================
        // TERMINATE CONNECTION
        // ============================================

        const terminateConnection = (
            nextState: ClassroomConnectionState,
        ): void => {
            if (!isActive || isTerminal) {
                return;
            }

            isTerminal = true;

            currentParticipant = null;

            signalListener = null;

            participantMap.clear();

            pendingParticipantChanges.clear();

            pendingSignals.length = 0;

            setState(nextState);

            socket?.disconnect();
        };

        // ============================================
        // SIGNAL SUBSCRIPTION
        // ============================================

        const subscribeToSignals = (
            listener: SignalListener,
        ): (() => void) => {
            if (!isActive || isTerminal) {
                return () => { };
            }

            signalListener = listener;

            const bufferedSignals =
                pendingSignals.splice(0);

            for (const event of bufferedSignals) {
                listener(event);
            }

            return () => {
                if (signalListener === listener) {
                    signalListener = null;
                }
            };
        };

        // ============================================
        // RECEIVE OR BUFFER WEBRTC SIGNAL
        // ============================================

        const handleWebRTCSignal = (
            event: WebRTCSignalEvent,
        ): void => {
            if (
                !isActive ||
                isTerminal ||
                event.liveSessionId !== access.liveSessionId
            ) {
                return;
            }

            if (signalListener) {
                signalListener(event);

                return;
            }

            if (
                pendingSignals.length >= MAX_PENDING_SIGNALS
            ) {
                terminateConnection({
                    status: "error",

                    message:
                        "Unable to initialize classroom media. Please reconnect.",
                });

                return;
            }

            pendingSignals.push(event);
        };

        // ============================================
        // PUBLISH PARTICIPANTS
        // ============================================

        const publishParticipants = (): void => {
            if (
                !isActive ||
                isTerminal ||
                !socket ||
                !socket.connected ||
                !currentParticipant
            ) {
                return;
            }

            setState({
                status: "joined",

                socket,

                participant: currentParticipant,

                participants: Array.from(
                    participantMap.values(),
                ),

                subscribeToSignals,
            });
        };

        // ============================================
        // PARTICIPANT JOINED
        // ============================================

        const handleParticipantJoined = (
            event: ClassroomParticipantEvent,
        ): void => {
            if (
                !isActive ||
                isTerminal ||
                event.liveSessionId !== access.liveSessionId
            ) {
                return;
            }

            const participant = event.participant;

            if (!currentParticipant) {
                pendingParticipantChanges.set(
                    participant.socketId,

                    participant,
                );

                return;
            }

            participantMap.set(
                participant.socketId,

                participant,
            );

            publishParticipants();
        };

        // ============================================
        // PARTICIPANT LEFT
        // ============================================

        const handleParticipantLeft = (
            event: ClassroomParticipantEvent,
        ): void => {
            if (
                !isActive ||
                isTerminal ||
                event.liveSessionId !== access.liveSessionId
            ) {
                return;
            }

            const socketId = event.participant.socketId;

            if (!currentParticipant) {
                pendingParticipantChanges.set(
                    socketId,

                    null,
                );

                return;
            }

            participantMap.delete(socketId);

            publishParticipants();
        };

        // ============================================
        // INITIALIZE CONNECTION
        // ============================================

        const initializeConnection = (): void => {
            if (!isActive || isTerminal) {
                return;
            }

            try {
                const accessToken =
                    useAuthStore.getState().accessToken;

                if (!accessToken) {
                    throw new Error(
                        "Authentication token is unavailable.",
                    );
                }

                const client =
                    createClassroomSocket(accessToken);

                socket = client;

                // ============================================
                // SOCKET CONNECTED
                // ============================================

                client.on("connect", () => {
                    if (!isActive || isTerminal) {
                        return;
                    }

                    setState({
                        status: "joining",
                    });

                    client
                        .timeout(JOIN_TIMEOUT_MS)
                        .emit(
                            "classroom:join",

                            {
                                liveSessionId:
                                    access.liveSessionId,
                            },

                            (error, result) => {
                                if (
                                    !isActive ||
                                    isTerminal ||
                                    !client.connected
                                ) {
                                    return;
                                }

                                if (error || !result) {
                                    terminateConnection({
                                        status: "error",

                                        message:
                                            "The classroom did not respond. Please try again.",
                                    });

                                    return;
                                }

                                if (!result.success) {
                                    terminateConnection({
                                        status: "error",

                                        message: result.message,
                                    });

                                    return;
                                }

                                const data = result.data;

                                // ====================================
                                // VALIDATE JOIN RESPONSE
                                // ====================================

                                if (
                                    data.liveSessionId !==
                                    access.liveSessionId ||

                                    data.roomId !== access.roomId ||

                                    data.participant.userId !==
                                    access.userId ||

                                    data.participant.classroomRole !==
                                    access.classroomRole ||

                                    data.participant.socketId !==
                                    client.id
                                ) {
                                    terminateConnection({
                                        status: "error",

                                        message:
                                            "Invalid classroom membership response.",
                                    });

                                    return;
                                }

                                // ====================================
                                // INITIALIZE PARTICIPANT LIST
                                // ====================================

                                participantMap.clear();

                                for (
                                    const participant of data.participants
                                ) {
                                    participantMap.set(
                                        participant.socketId,

                                        participant,
                                    );
                                }

                                for (
                                    const [
                                        socketId,
                                        participant,
                                    ] of pendingParticipantChanges
                                ) {
                                    if (participant) {
                                        participantMap.set(
                                            socketId,

                                            participant,
                                        );
                                    } else {
                                        participantMap.delete(socketId);
                                    }
                                }

                                pendingParticipantChanges.clear();

                                currentParticipant = data.participant;

                                participantMap.set(
                                    currentParticipant.socketId,

                                    currentParticipant,
                                );

                                publishParticipants();
                            },
                        );
                });

                // ============================================
                // CONNECTION EVENTS
                // ============================================

                client.on("connect_error", (error) => {
                    terminateConnection({
                        status: "error",

                        message:
                            error.message ||
                            "Unable to connect to the classroom.",
                    });
                });

                client.on("disconnect", () => {
                    terminateConnection({
                        status: "disconnected",

                        message:
                            "Your classroom connection was disconnected. Please rejoin the classroom.",
                    });
                });

                // ============================================
                // PARTICIPANT EVENTS
                // ============================================

                client.on(
                    "classroom:participant-joined",

                    handleParticipantJoined,
                );

                client.on(
                    "classroom:participant-left",

                    handleParticipantLeft,
                );

                // ============================================
                // WEBRTC SIGNALS
                // ============================================

                client.on(
                    "webrtc:signal",

                    handleWebRTCSignal,
                );

                // ============================================
                // CLASSROOM CLOSED
                // ============================================

                client.on("classroom:closed", (event) => {
                    if (
                        event.liveSessionId !== access.liveSessionId
                    ) {
                        return;
                    }

                    terminateConnection({
                        status: "closed",

                        closedStatus: event.status,
                    });
                });

                client.connect();
            } catch (error: unknown) {
                terminateConnection({
                    status: "error",

                    message:
                        error instanceof Error
                            ? error.message
                            : "Unable to initialize classroom connection.",
                });
            }
        };

        queueMicrotask(initializeConnection);

        // ============================================
        // CLEANUP
        // ============================================

        return () => {
            isActive = false;

            isTerminal = true;

            currentParticipant = null;

            signalListener = null;

            participantMap.clear();

            pendingParticipantChanges.clear();

            pendingSignals.length = 0;

            if (socket) {
                socket.removeAllListeners();

                socket.disconnect();

                socket = null;
            }
        };
    }, [access]);

    return state;
}