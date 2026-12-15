import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    ClassroomWebRTCService,
    type ClassroomRemotePeer,
} from "../services/classroomWebRTC.service";

import type {
    JoinedClassroomConnection,
} from "./useClassroomSocket";

// ============================================
// CLASSROOM WEBRTC HOOK
// ============================================

export function useClassroomWebRTC(
    connection: JoinedClassroomConnection,

    liveSessionId: string,

    localStream: MediaStream | null,
) {
    const {
        socket,

        participant,

        participants,

        subscribeToSignals,
    } = connection;

    const serviceRef =
        useRef<ClassroomWebRTCService | null>(null);

    const participantsRef =
        useRef(participants);

    const localStreamRef =
        useRef(localStream);

    const [remotePeers, setRemotePeers] =
        useState<ClassroomRemotePeer[]>([]);

    const [errorMessage, setErrorMessage] =
        useState<string | null>(null);

    // ============================================
    // INITIALIZE WEBRTC SERVICE
    // ============================================

    useEffect(() => {
        let isActive = true;

        let service: ClassroomWebRTCService | null =
            null;

        let unsubscribe: (() => void) | null =
            null;

        const initialize = (): void => {
            if (!isActive) {
                return;
            }

            if (
                typeof RTCPeerConnection === "undefined"
            ) {
                setErrorMessage(
                    "WebRTC is not supported by this browser.",
                );

                return;
            }

            try {
                const instance =
                    new ClassroomWebRTCService(
                        socket,

                        liveSessionId,

                        participant,

                        (peers) => {
                            if (isActive) {
                                setRemotePeers(peers);
                            }
                        },

                        (message) => {
                            if (isActive) {
                                setErrorMessage(message);
                            }
                        },
                    );

                service = instance;

                serviceRef.current = instance;

                instance.setLocalStream(
                    localStreamRef.current,
                );

                instance.syncParticipants(
                    participantsRef.current,
                );

                unsubscribe = subscribeToSignals(
                    (event) => {
                        instance.receiveSignal(event);
                    },
                );
            } catch (error: unknown) {
                service?.dispose();

                serviceRef.current = null;

                if (isActive) {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "Unable to initialize WebRTC.",
                    );
                }
            }
        };

        queueMicrotask(initialize);

        return () => {
            isActive = false;

            unsubscribe?.();

            service?.dispose();

            if (serviceRef.current === service) {
                serviceRef.current = null;
            }
        };
    }, [
        socket,

        liveSessionId,

        participant,

        subscribeToSignals,
    ]);

    // ============================================
    // SYNCHRONIZE PARTICIPANT MEMBERSHIP
    // ============================================

    useEffect(() => {
        participantsRef.current = participants;

        serviceRef.current?.syncParticipants(
            participants,
        );
    }, [participants]);

    // ============================================
    // SYNCHRONIZE LOCAL MEDIA TRACKS
    // ============================================

    useEffect(() => {
        localStreamRef.current = localStream;

        serviceRef.current?.setLocalStream(
            localStream,
        );
    }, [localStream]);

    return {
        remotePeers,

        errorMessage,

        clearError: () => setErrorMessage(null),
    };
}