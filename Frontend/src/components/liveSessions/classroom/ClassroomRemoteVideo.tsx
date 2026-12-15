import { useEffect, useRef, useState } from "react";

import { Play, UserRound, VideoOff } from "lucide-react";

import type { ClassroomRemotePeer } from "../../../services/classroomWebRTC.service";

interface ClassroomRemoteVideoProps {
  peer: ClassroomRemotePeer;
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

export default function ClassroomRemoteVideo({ peer }: ClassroomRemoteVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [isPlaybackBlocked, setIsPlaybackBlocked] = useState(false);

  const {
    participant,

    stream,

    connectionState,

    errorMessage,

    isRemoteCameraEnabled,
  } = peer;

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
  // REMOTE PARTICIPANT MEDIA
  // ============================================

  return (
    <article className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
      {/* Remote media */}

      <div className="relative flex aspect-video items-center justify-center overflow-hidden bg-slate-950">
        {/* Keep the media element mounted to preserve audio */}

        {stream && (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className={`
              absolute inset-0 h-full w-full object-contain
              ${shouldShowVideo ? "opacity-100" : "opacity-0"}
            `}
          />
        )}

        {/* Remote camera disabled or unavailable */}

        {!shouldShowVideo && (
          <div className="flex flex-col items-center justify-center p-4 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-800">
              {isRemoteCameraEnabled === false ? (
                <VideoOff size={30} className="text-slate-400" />
              ) : (
                <UserRound size={30} className="text-slate-400" />
              )}
            </div>

            <p className="mt-3 text-sm text-slate-400">
              {isRemoteCameraEnabled === false ? "Camera is off" : "Waiting for remote media"}
            </p>
          </div>
        )}

        {/* Browser autoplay fallback */}

        {stream && isPlaybackBlocked && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60">
            <button
              type="button"
              onClick={() => {
                void handlePlay();
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
            >
              <Play size={17} />

              {shouldShowVideo ? "Play Audio and Video" : "Play Audio"}
            </button>
          </div>
        )}

        {/* Participant identity */}

        <span className="absolute bottom-3 left-3 rounded-md bg-black/70 px-2.5 py-1.5 text-xs font-medium text-white">
          {participant.displayName}
        </span>

        {/* Remote camera status */}

        {isRemoteCameraEnabled === false && (
          <span className="absolute right-3 top-3 flex items-center gap-1.5 rounded-md bg-black/70 px-2.5 py-1.5 text-xs font-medium text-slate-300">
            <VideoOff size={14} />
            Camera Off
          </span>
        )}
      </div>

      {/* Connection details */}

      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <span className="text-xs font-medium text-slate-400">
          {participant.classroomRole === "host" ? "Host" : "Participant"}
        </span>

        <span className={`text-xs font-semibold ${CONNECTION_STATUS_STYLES[connectionState]}`}>
          {CONNECTION_STATUS_LABELS[connectionState]}
        </span>
      </div>

      {/* Remote connection errors */}

      {errorMessage && (
        <p role="alert" className="border-t border-slate-800 px-4 py-3 text-xs text-red-400">
          {errorMessage}
        </p>
      )}
    </article>
  );
}
