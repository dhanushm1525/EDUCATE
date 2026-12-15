import { useEffect, useRef } from "react";

import { AlertCircle, Loader2, Mic, MicOff, Video, VideoOff, X } from "lucide-react";

import { useClassroomMedia } from "../../../hooks/useClassroomMedia";

interface ClassroomMediaPanelProps {
  displayName: string;
}

// ============================================
// CLASSROOM MEDIA PANEL
// ============================================

export default function ClassroomMediaPanel({ displayName }: ClassroomMediaPanelProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const {
    stream,

    isCameraEnabled,

    isMicrophoneEnabled,

    isCameraLoading,

    isMicrophoneLoading,

    errorMessage,

    toggleCamera,

    toggleMicrophone,

    clearError,
  } = useClassroomMedia();

  // ============================================
  // ATTACH LOCAL VIDEO STREAM
  // ============================================

  useEffect(() => {
    const video = videoRef.current;

    if (!video || !isCameraEnabled || !stream) {
      return;
    }

    video.srcObject = stream;

    return () => {
      video.srcObject = null;
    };
  }, [stream, isCameraEnabled]);

  // ============================================
  // RENDER MEDIA PANEL
  // ============================================

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
      {/* Media preview */}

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
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-slate-800">
              <VideoOff size={36} className="text-slate-400" />
            </div>

            <h3 className="mt-5 text-lg font-semibold text-white">Camera is off</h3>

            <p className="mt-2 text-sm text-slate-400">Enable your camera to preview your video.</p>
          </div>
        )}

        {/* Participant identity */}

        <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-lg bg-black/70 px-3 py-2 text-sm text-white">
          {isMicrophoneEnabled ? (
            <Mic size={16} className="text-emerald-400" />
          ) : (
            <MicOff size={16} className="text-red-400" />
          )}

          <span>{displayName} (You)</span>
        </div>

        {/* Preview indicator */}

        <span className="absolute right-4 top-4 rounded-lg bg-black/70 px-3 py-1.5 text-xs font-medium text-slate-200">
          Local Preview
        </span>
      </div>

      {/* Media error */}

      {errorMessage && (
        <div
          role="alert"
          className="mx-4 mt-4 flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4"
        >
          <AlertCircle size={20} className="mt-0.5 shrink-0 text-amber-400" />

          <p className="flex-1 text-sm text-amber-300">{errorMessage}</p>

          <button
            type="button"
            onClick={clearError}
            aria-label="Dismiss media error"
            className="text-amber-400 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Media controls */}

      <div className="flex flex-wrap items-center justify-center gap-6 border-t border-slate-800 p-5">
        {/* Microphone */}

        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            disabled={isMicrophoneLoading}
            onClick={() => {
              void toggleMicrophone();
            }}
            aria-label={isMicrophoneEnabled ? "Mute microphone" : "Unmute microphone"}
            aria-pressed={isMicrophoneEnabled}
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

        {/* Camera */}

        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            disabled={isCameraLoading}
            onClick={() => {
              void toggleCamera();
            }}
            aria-label={isCameraEnabled ? "Turn camera off" : "Turn camera on"}
            aria-pressed={isCameraEnabled}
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

      {/* Current media availability */}

      <div className="border-t border-slate-800 px-4 py-3 text-center">
        <p className="text-xs text-slate-400">
          Your audio and video are not being transmitted to other participants yet.
        </p>
      </div>
    </section>
  );
}
