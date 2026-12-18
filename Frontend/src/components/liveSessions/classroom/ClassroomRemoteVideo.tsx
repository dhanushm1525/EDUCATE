import { useEffect, useRef, useState } from "react";

import { Play, VideoOff, Pin } from "lucide-react";

import type { ClassroomRemotePeer } from "../../../services/classroomWebRTC.service";

interface ClassroomRemoteVideoProps {
  peer: ClassroomRemotePeer;
  isPinned?: boolean;
}

// ============================================
// CONNECTION STATUS PRESENTATION
// ============================================

const CONNECTION_STATUS_LABELS: Record<RTCPeerConnectionState, string> = {
  new: "Waiting for connection",
  connecting: "Connecting",
  connected: "Connected",
  disconnected: "Disconnected",
  failed: "Connection failed",
  closed: "Closed",
};

const CONNECTION_STATUS_STYLES: Record<RTCPeerConnectionState, string> = {
  new: "text-slate-400",
  connecting: "text-amber-400",
  connected: "text-emerald-400",
  disconnected: "text-amber-400",
  failed: "text-red-400",
  closed: "text-slate-400",
};

// ============================================
// REMOTE PARTICIPANT VIDEO
// ============================================

export default function ClassroomRemoteVideo({
  peer,
  isPinned = false,
}: ClassroomRemoteVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [isPlaybackBlocked, setIsPlaybackBlocked] = useState(false);

  const { participant, stream, connectionState, errorMessage, isRemoteCameraEnabled } = peer;

  // ============================================
  // REMOTE CAMERA VISIBILITY
  // ============================================

  const shouldShowVideo = stream !== null && isRemoteCameraEnabled === true;

  // ============================================
  // ATTACH REMOTE MEDIA STREAM
  // ============================================

  useEffect(() => {
    const video = videoRef.current;

    if (!video || !stream) {
      return;
    }

    let isActive = true;

    video.srcObject = stream;

    void video
      .play()
      .then(() => {
        if (isActive) {
          setIsPlaybackBlocked(false);
        }
      })
      .catch(() => {
        if (isActive) {
          setIsPlaybackBlocked(true);
        }
      });

    return () => {
      isActive = false;

      video.srcObject = null;
    };
  }, [stream]);

  // ============================================
  // MANUAL PLAYBACK
  // ============================================

  const handlePlay = async (): Promise<void> => {
    if (!videoRef.current) {
      return;
    }

    try {
      await videoRef.current.play();

      setIsPlaybackBlocked(false);
    } catch {
      setIsPlaybackBlocked(true);
    }
  };

  // ============================================
  // PARTICIPANT INITIALS
  // ============================================

  const initials =
    participant.displayName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "?";

  return (
    <article className="edu-classroom-tile relative isolate min-w-0 overflow-hidden rounded-2xl border border-slate-700/70 bg-[#202b40]">
      {/* Keep media mounted to preserve audio
          even when the camera is disabled. */}

      {stream && (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          className={`absolute inset-0 size-full object-contain ${
            shouldShowVideo ? "opacity-100" : "opacity-0"
          }`}
        />
      )}

      {/* CAMERA OFF PLACEHOLDER */}

      {!shouldShowVideo && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
          <div className="edu-classroom-avatar flex items-center justify-center rounded-full bg-violet-500/25 text-2xl font-semibold text-violet-200">
            {initials}
          </div>

          <span className="edu-classroom-camera-caption text-xs text-slate-300">
            {connectionState === "new" || connectionState === "connecting"
              ? "Connecting…"
              : isRemoteCameraEnabled === false
                ? "Camera off"
                : "Waiting for media"}
          </span>
        </div>
      )}

      {/* PARTICIPANT BADGES */}

      <div className="absolute left-2 top-2 flex flex-wrap items-center gap-1">
        {participant.classroomRole === "host" && (
          <span className="rounded-md bg-indigo-950/80 px-2 py-1 text-[10px] font-semibold text-indigo-100">
            Teacher
          </span>
        )}

        {isPinned && (
          <span className="flex items-center gap-1 rounded-md bg-indigo-600 px-2 py-1 text-[10px] font-semibold text-white">
            <Pin size={11} />
            Pinned
          </span>
        )}
      </div>

      {/* CONNECTION STATUS */}

      {connectionState !== "connected" && (
        <span
          title={CONNECTION_STATUS_LABELS[connectionState]}
          className={`absolute right-2 top-2 max-w-[45%] truncate rounded-md bg-black/70 px-1.5 py-1 text-[10px] font-semibold ${CONNECTION_STATUS_STYLES[connectionState]}`}
        >
          {CONNECTION_STATUS_LABELS[connectionState]}
        </span>
      )}

      {/* PARTICIPANT NAME */}

      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/80 to-transparent px-2 pb-2 pt-5">
        <span className="truncate text-xs font-semibold text-white sm:text-sm">
          {participant.displayName}
        </span>

        {!shouldShowVideo && <VideoOff size={14} className="shrink-0 text-slate-200" />}
      </div>

      {/* CONNECTION ERROR */}

      {errorMessage && (
        <p
          role="alert"
          className="absolute left-2 right-2 top-12 rounded-lg bg-red-950/90 px-2 py-1.5 text-xs text-red-200"
        >
          {errorMessage}
        </p>
      )}

      {/* AUTOPLAY FALLBACK */}

      {stream && isPlaybackBlocked && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/70">
          <button
            type="button"
            onClick={() => {
              void handlePlay();
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            <Play size={17} />

            {shouldShowVideo ? "Play Audio and Video" : "Play Audio"}
          </button>
        </div>
      )}
    </article>
  );
}
