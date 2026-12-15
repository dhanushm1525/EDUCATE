import { useEffect, useState } from "react";

import { createClassroomSocket } from "../services/classroomSocket.service";

import { useAuthStore } from "../store/authStore";

import type {
    LiveSessionClassroomAccess,
} from "../types/learnerLiveSession";

import type {
    ClassroomSocket,
    ClassroomParticipant,
    ClassroomParticipantEvent,
    ClassroomClosedStatus,
} from "../types/classroomSocket";

// ============================================
// CONNECTION CONFIGURATION
// ============================================

const JOIN_TIMEOUT_MS = 15_000;

// ============================================
// CLASSROOM CONNECTION STATE
// ============================================

export type ClassroomConnectionState =
    | {
        status: "connecting" | "joining";
    }
    | {
        status: "joined";

        socket: ClassroomSocket;

        participant: ClassroomParticipant;

        participants: ClassroomParticipant[];
    }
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

        // Participants are identified by socket ID,
        // matching the backend room membership.

        const participantMap =
            new Map<string, ClassroomParticipant>();

        // Buffer participant changes received before
        // completion of the initial join acknowledgement.

        const pendingParticipantChanges =
            new Map<string, ClassroomParticipant | null>();

        // ============================================
        // TERMINATE CURRENT CONNECTION
        // ============================================

        const terminateConnection = (
            nextState: ClassroomConnectionState,
        ): void => {
            if (!isActive || isTerminal) {
                return;
            }

            isTerminal = true;

            currentParticipant = null;

            participantMap.clear();

            pendingParticipantChanges.clear();

            setState(nextState);

            socket?.disconnect();
        };

        // ============================================
        // PUBLISH CURRENT PARTICIPANT STATE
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

            const socketId =
                event.participant.socketId;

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
        // INITIALIZE CLASSROOM CONNECTION
        // ============================================

        const initializeConnection = (): void => {
            if (!isActive || isTerminal) {
                return;
            }

            try {
                // Read the latest token after HTTP access
                // authorization has completed.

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

                // ========================================
                // SOCKET CONNECTED
                // ========================================

                client.on("connect", () => {
                    if (!isActive || isTerminal) {
                        return;
                    }

                    setState({
                        status: "joining",
                    });

                    // ======================================
                    // JOIN AUTHORIZED CLASSROOM ROOM
                    // ======================================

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

                                // ==================================
                                // JOIN ACKNOWLEDGEMENT TIMEOUT
                                // ==================================

                                if (error || !result) {
                                    terminateConnection({
                                        status: "error",

                                        message:
                                            "The classroom did not respond. Please try again.",
                                    });

                                    return;
                                }

                                // ==================================
                                // BACKEND REJECTED CLASSROOM JOIN
                                // ==================================

                                if (!result.success) {
                                    terminateConnection({
                                        status: "error",

                                        message: result.message,
                                    });

                                    return;
                                }

                                const data = result.data;

                                // ==================================
                                // VALIDATE JOIN RESPONSE IDENTITY
                                // ==================================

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

                                // ==================================
                                // INITIALIZE PARTICIPANT LIST
                                // ==================================

                                participantMap.clear();

                                for (
                                    const participant of data.participants
                                ) {
                                    participantMap.set(
                                        participant.socketId,

                                        participant,
                                    );
                                }

                                // Apply updates received while joining.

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
                                        participantMap.delete(
                                            socketId,
                                        );
                                    }
                                }

                                pendingParticipantChanges.clear();

                                currentParticipant =
                                    data.participant;

                                // Ensure the current connection is
                                // included in the participant list.

                                participantMap.set(
                                    currentParticipant.socketId,

                                    currentParticipant,
                                );

                                publishParticipants();
                            },
                        );
                });

                // ========================================
                // CONNECTION ERROR
                // ========================================

                client.on(
                    "connect_error",

                    (error) => {
                        terminateConnection({
                            status: "error",

                            message:
                                error.message ||
                                "Unable to connect to the classroom.",
                        });
                    },
                );

                // ========================================
                // SOCKET DISCONNECTED
                // ========================================

                client.on("disconnect", () => {
                    terminateConnection({
                        status: "disconnected",

                        message:
                            "Your classroom connection was disconnected. Please rejoin the classroom.",
                    });
                });

                // ========================================
                // PARTICIPANT EVENTS
                // ========================================

                client.on(
                    "classroom:participant-joined",

                    handleParticipantJoined,
                );

                client.on(
                    "classroom:participant-left",

                    handleParticipantLeft,
                );

                // ========================================
                // CLASSROOM CLOSED
                // ========================================

                client.on(
                    "classroom:closed",

                    (event) => {
                        if (
                            event.liveSessionId !==
                            access.liveSessionId
                        ) {
                            return;
                        }

                        terminateConnection({
                            status: "closed",

                            closedStatus: event.status,
                        });
                    },
                );

                // All listeners are registered before
                // connecting the socket.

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

        // Start initialization after effect setup.
        // This also enables cleanup before an interrupted
        // React StrictMode initialization proceeds.

        queueMicrotask(initializeConnection);

        // ============================================
        // CLEANUP ON UNMOUNT
        // ============================================

        return () => {
            isActive = false;

            isTerminal = true;

            currentParticipant = null;

            participantMap.clear();

            pendingParticipantChanges.clear();

            if (socket) {
                socket.removeAllListeners();

                socket.disconnect();

                socket = null;
            }
        };
    }, [access]);

    return state;
}