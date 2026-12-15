import { useEffect, useRef, useState } from "react";

type MediaDeviceKind = "audio" | "video";

type MediaTracks = Record<
    MediaDeviceKind,
    MediaStreamTrack | null
>;

type PendingDevices = Record<MediaDeviceKind, boolean>;

// ============================================
// MEDIA ERROR MESSAGES
// ============================================

const MEDIA_ERROR_MESSAGES: Record<string, string> = {
    NotAllowedError:
        "Permission denied. Allow access in your browser settings.",

    NotFoundError:
        "The requested media device was not found.",

    NotReadableError:
        "The device is unavailable or may be used by another application.",

    OverconstrainedError:
        "The device does not support the requested configuration.",

    AbortError:
        "The media device could not be started.",

    SecurityError:
        "Media access has been blocked by the browser.",
};

function getMediaErrorMessage(error: unknown): string {
    if (error instanceof Error) {
        return (
            MEDIA_ERROR_MESSAGES[error.name] ??
            error.message
        );
    }

    return "Unable to access the media device.";
}

// ============================================
// CLASSROOM MEDIA HOOK
// ============================================

export function useClassroomMedia() {
    const tracksRef = useRef<MediaTracks>({
        audio: null,

        video: null,
    });

    const pendingRef = useRef<PendingDevices>({
        audio: false,

        video: false,
    });

    const lifecycleRef = useRef(0);

    const [stream, setStream] =
        useState<MediaStream | null>(null);

    const [pendingDevices, setPendingDevices] =
        useState<PendingDevices>({
            audio: false,

            video: false,
        });

    const [errorMessage, setErrorMessage] =
        useState<string | null>(null);

    // ============================================
    // DERIVED MEDIA STATE
    // ============================================

    const isCameraEnabled =
        stream
            ?.getVideoTracks()
            .some((track) => track.readyState === "live") ??
        false;

    const isMicrophoneEnabled =
        stream
            ?.getAudioTracks()
            .some((track) => track.readyState === "live") ??
        false;

    // ============================================
    // SYNCHRONIZE LOCAL MEDIA STREAM
    // ============================================

    const synchronizeStream = (): void => {
        const tracks = Object.values(
            tracksRef.current,
        ).filter(
            (track): track is MediaStreamTrack =>
                track !== null &&
                track.readyState === "live",
        );

        setStream(
            tracks.length > 0
                ? new MediaStream(tracks)
                : null,
        );
    };

    // ============================================
    // STOP MEDIA DEVICE
    // ============================================

    const stopDevice = (
        kind: MediaDeviceKind,
    ): void => {
        const track = tracksRef.current[kind];

        if (!track) {
            return;
        }

        track.onended = null;

        track.stop();

        tracksRef.current[kind] = null;

        synchronizeStream();
    };

    // ============================================
    // START MEDIA DEVICE
    // ============================================

    const startDevice = async (
        kind: MediaDeviceKind,
    ): Promise<void> => {
        if (
            pendingRef.current[kind] ||
            tracksRef.current[kind]?.readyState === "live"
        ) {
            return;
        }

        setErrorMessage(null);

        if (
            !window.isSecureContext ||
            !navigator.mediaDevices?.getUserMedia
        ) {
            setErrorMessage(
                "Camera and microphone access requires HTTPS or localhost.",
            );

            return;
        }

        const lifecycle = lifecycleRef.current;

        pendingRef.current[kind] = true;

        setPendingDevices({
            ...pendingRef.current,
        });

        let acquiredStream: MediaStream | null = null;

        try {
            // Request only the selected media device.

            acquiredStream =
                await navigator.mediaDevices.getUserMedia({
                    video: kind === "video",

                    audio: kind === "audio",
                });

            // ============================================
            // CLASSROOM WAS LEFT DURING PERMISSION REQUEST
            // ============================================

            if (lifecycle !== lifecycleRef.current) {
                acquiredStream
                    .getTracks()
                    .forEach((track) => track.stop());

                return;
            }

            const track = acquiredStream
                .getTracks()
                .find(
                    (mediaTrack) =>
                        mediaTrack.kind === kind &&
                        mediaTrack.readyState === "live",
                );

            if (!track) {
                throw new Error(
                    "No active media track was returned.",
                );
            }

            // Stop any unexpected additional tracks.

            acquiredStream
                .getTracks()
                .filter(
                    (mediaTrack) => mediaTrack !== track,
                )
                .forEach(
                    (mediaTrack) => mediaTrack.stop(),
                );

            const previousTrack =
                tracksRef.current[kind];

            if (previousTrack) {
                previousTrack.onended = null;

                previousTrack.stop();
            }

            tracksRef.current[kind] = track;

            // ============================================
            // HANDLE DEVICE DISCONNECTION
            // ============================================

            track.onended = () => {
                if (
                    lifecycle !== lifecycleRef.current ||
                    tracksRef.current[kind] !== track
                ) {
                    return;
                }

                tracksRef.current[kind] = null;

                synchronizeStream();

                setErrorMessage(
                    kind === "video"
                        ? "Your camera was disconnected."
                        : "Your microphone was disconnected.",
                );
            };

            synchronizeStream();
        } catch (error: unknown) {
            acquiredStream
                ?.getTracks()
                .forEach((track) => track.stop());

            if (lifecycle === lifecycleRef.current) {
                setErrorMessage(
                    getMediaErrorMessage(error),
                );
            }
        } finally {
            if (lifecycle === lifecycleRef.current) {
                pendingRef.current[kind] = false;

                setPendingDevices({
                    ...pendingRef.current,
                });
            }
        }
    };

    // ============================================
    // TOGGLE CAMERA
    // ============================================

    const toggleCamera = async (): Promise<void> => {
        if (pendingRef.current.video) {
            return;
        }

        if (
            tracksRef.current.video?.readyState === "live"
        ) {
            stopDevice("video");

            return;
        }

        await startDevice("video");
    };

    // ============================================
    // TOGGLE MICROPHONE
    // ============================================

    const toggleMicrophone =
        async (): Promise<void> => {
            if (pendingRef.current.audio) {
                return;
            }

            if (
                tracksRef.current.audio?.readyState === "live"
            ) {
                stopDevice("audio");

                return;
            }

            await startDevice("audio");
        };

    // ============================================
    // RELEASE MEDIA ON UNMOUNT
    // ============================================

    useEffect(() => {
        return () => {
            // Invalidate outstanding permission requests.

            lifecycleRef.current += 1;

            for (const track of Object.values(
                tracksRef.current,
            )) {
                if (track) {
                    track.onended = null;

                    track.stop();
                }
            }

            tracksRef.current = {
                audio: null,

                video: null,
            };

            pendingRef.current = {
                audio: false,

                video: false,
            };
        };
    }, []);

    return {
        stream,

        isCameraEnabled,

        isMicrophoneEnabled,

        isCameraLoading: pendingDevices.video,

        isMicrophoneLoading: pendingDevices.audio,

        errorMessage,

        toggleCamera,

        toggleMicrophone,

        clearError: () => setErrorMessage(null),
    };
}