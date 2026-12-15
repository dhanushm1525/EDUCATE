import { useEffect, useRef } from "react";

import { AlertCircle, Loader2, Mic, MicOff, Video, VideoOff, X } from "lucide-react";

import { useClassroomMedia } from "../../../hooks/useClassroomMedia";

import { useClassroomWebRTC } from "../../../hooks/useClassroomWebRTC";

import ClassroomRemoteVideo from "./ClassroomRemoteVideo";

import type { JoinedClassroomConnection } from "../../../hooks/useClassroomSocket";

interface ClassroomMediaPanelProps {
  connection: JoinedClassroomConnection;

  liveSessionId: string;
}

// ============================================
// CLASSROOM MEDIA PANEL
// ============================================

export default function ClassroomMediaPanel({
  connection,

  liveSessionId,
}: ClassroomMediaPanelProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const {
    stream,

    isCameraEnabled,

    isMicrophoneEnabled,

    isCameraLoading,

    isMicrophoneLoading,

    errorMessage: mediaError,

    toggleCamera,

    toggleMicrophone,

    clearError: clearMediaError,
  } = useClassroomMedia();

  // ============================================
  // WEBRTC CONNECTIONS
  // ============================================

  const {
    remotePeers,

    errorMessage: webRTCError,

    clearError: clearWebRTCError,
  } = useClassroomWebRTC(
    connection,

    liveSessionId,

    stream,
  );

  // ============================================
  // ATTACH LOCAL MEDIA STREAM
  // ============================================

  useEffect(() => {
    const video = videoRef.current;

    if (!video || !stream || !isCameraEnabled) {
      return;
    }

    video.srcObject = stream;

    return () => {
      video.srcObject = null;
    };
  }, [stream, isCameraEnabled]);

  const displayName = connection.participant.displayName;

  const connectedPeers = remotePeers.filter((peer) => peer.connectionState === "connected").length;

  const errorMessage = mediaError ?? webRTCError;

  const dismissError = (): void => {
    if (mediaError) {
      clearMediaError();
    } else {
      clearWebRTCError();
    }
  };

  // ============================================
  // CLASSROOM MEDIA WORKSPACE
  // ============================================

  return (
    <div className="space-y-5">
      {/* Remote media */}

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold text-white">Live Classroom</h3>

          <span className="text-xs text-slate-400">
            {connectedPeers} media {connectedPeers === 1 ? "connection" : "connections"}
          </span>
        </div>

        {remotePeers.length > 0 ? (
          <div
            className={`grid gap-4 ${
              remotePeers.length === 1 ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"
            }`}
          >
            {remotePeers.map((peer) => (
              <ClassroomRemoteVideo key={peer.participant.socketId} peer={peer} />
            ))}
          </div>
        ) : (
          <div className="flex min-h-48 flex-col items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center">
            <Video size={30} className="text-slate-500" />

            <p className="mt-3 text-sm text-slate-400">
              {connection.participant.classroomRole === "host"
                ? "Waiting for participants to connect."
                : "Waiting for the host's media connection."}
            </p>
          </div>
        )}
      </section>

      {/* Local media */}

      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
        <div className="relative flex aspect-video items-center justify-center overflow-hidden bg-slate-950">
          {isCameraEnabled ? (
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex flex-col items-center justify-center p-6 text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-800">
                <VideoOff size={32} className="text-slate-400" />
              </div>

              <h3 className="mt-4 text-lg font-semibold text-white">Camera is off</h3>

              <p className="mt-2 text-sm text-slate-400">Enable your camera to share your video.</p>
            </div>
          )}

          {/* Local participant identity */}

          <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-lg bg-black/70 px-3 py-2 text-sm text-white">
            {isMicrophoneEnabled ? (
              <Mic size={16} className="text-emerald-400" />
            ) : (
              <MicOff size={16} className="text-red-400" />
            )}

            <span>{displayName} (You)</span>
          </div>

          <span className="absolute right-4 top-4 rounded-lg bg-black/70 px-3 py-1.5 text-xs font-medium text-slate-200">
            Local Preview
          </span>
        </div>

        {/* Media errors */}

        {errorMessage && (
          <div
            role="alert"
            className="mx-4 mt-4 flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4"
          >
            <AlertCircle size={20} className="mt-0.5 shrink-0 text-amber-400" />

            <p className="flex-1 text-sm text-amber-300">{errorMessage}</p>

            <button
              type="button"
              onClick={dismissError}
              aria-label="Dismiss error"
              className="text-amber-400 hover:text-white"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* Media controls */}

        <div className="flex flex-wrap items-center justify-center gap-6 border-t border-slate-800 p-5">
          {/* Microphone control */}

          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              disabled={isMicrophoneLoading}
              aria-pressed={isMicrophoneEnabled}
              aria-label={isMicrophoneEnabled ? "Mute microphone" : "Unmute microphone"}
              onClick={() => {
                void toggleMicrophone();
              }}
              className={`
                flex h-12 w-12 items-center justify-center
                rounded-full transition
                disabled:cursor-not-allowed disabled:opacity-50
                ${
                  isMicrophoneEnabled
                    ? "bg-slate-700 text-white hover:bg-slate-600"
                    : "bg-red-600 text-white hover:bg-red-500"
                }
              `}
            >
              {isMicrophoneLoading ? (
                <Loader2 size={21} className="animate-spin" />
              ) : isMicrophoneEnabled ? (
                <Mic size={21} />
              ) : (
                <MicOff size={21} />
              )}
            </button>

            <span className="text-xs text-slate-400">
              {isMicrophoneLoading ? "Connecting..." : isMicrophoneEnabled ? "Mute" : "Unmute"}
            </span>
          </div>

          {/* Camera control */}

          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              disabled={isCameraLoading}
              aria-pressed={isCameraEnabled}
              aria-label={isCameraEnabled ? "Turn camera off" : "Turn camera on"}
              onClick={() => {
                void toggleCamera();
              }}
              className={`
                flex h-12 w-12 items-center justify-center
                rounded-full transition
                disabled:cursor-not-allowed disabled:opacity-50
                ${
                  isCameraEnabled
                    ? "bg-slate-700 text-white hover:bg-slate-600"
                    : "bg-red-600 text-white hover:bg-red-500"
                }
              `}
            >
              {isCameraLoading ? (
                <Loader2 size={21} className="animate-spin" />
              ) : isCameraEnabled ? (
                <Video size={21} />
              ) : (
                <VideoOff size={21} />
              )}
            </button>

            <span className="text-xs text-slate-400">
              {isCameraLoading ? "Connecting..." : isCameraEnabled ? "Stop Video" : "Start Video"}
            </span>
          </div>
        </div>

        <div className="border-t border-slate-800 px-4 py-3 text-center">
          <p className="text-xs text-slate-400">
            {connectedPeers > 0
              ? "Enabled media devices are shared with connected peers."
              : "Waiting for a WebRTC media connection."}
          </p>
        </div>
      </section>
    </div>
  );
}
