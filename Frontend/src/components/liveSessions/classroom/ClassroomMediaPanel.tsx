import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";

import {
  AlertCircle,
  Loader2,
  Mic,
  MicOff,
  Video,
  VideoOff,
  X,
  MessageSquare,
  UsersRound,
  LogOut,
  Pin,
  LayoutGrid,
} from "lucide-react";

import { useClassroomMedia } from "../../../hooks/useClassroomMedia";
import { useClassroomWebRTC } from "../../../hooks/useClassroomWebRTC";

import ClassroomRemoteVideo from "./ClassroomRemoteVideo";

import {
  resolveClassroomLayout,
  type ClassroomLayoutPreference,
} from "../../../utils/classroomLayout";

import type { ClassroomRemotePeer } from "../../../services/classroomWebRTC.service";
import type { JoinedClassroomConnection } from "../../../hooks/useClassroomSocket";

import "./classroomLayout.css";

interface ClassroomMediaPanelProps {
  connection: JoinedClassroomConnection;
  liveSessionId: string;
  backPath: string;
  participantCount: number;
  activePanel: "chat" | "participants" | null;
  onTogglePanel: (panel: "chat" | "participants") => void;
  sidebar: ReactNode;
}

// ============================================
// CLASSROOM MEDIA PANEL
// ============================================

export default function ClassroomMediaPanel({
  connection,
  liveSessionId,
  backPath,
  participantCount,
  activePanel,
  onTogglePanel,
  sidebar,
}: ClassroomMediaPanelProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [layoutPreference, setLayoutPreference] = useState<ClassroomLayoutPreference>("auto");

  // ============================================
  // LOCAL MEDIA
  // ============================================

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
  } = useClassroomWebRTC(connection, liveSessionId, stream);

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

  // ============================================
  // CONNECTION INFORMATION
  // ============================================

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

  const initials =
    displayName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "Y";

  // ============================================
  // PARTICIPANT MANAGEMENT
  // ============================================

  // Participant membership determines the layout,
  // independently of WebRTC connection status.

  const participants = new Map(
    connection.participants.map((participant) => [participant.socketId, participant]),
  );

  participants.set(connection.participant.socketId, connection.participant);

  // Place the teacher first.

  const orderedParticipants = Array.from(participants.values()).sort(
    (first, second) =>
      Number(second.classroomRole === "host") - Number(first.classroomRole === "host"),
  );

  // ============================================
  // ADAPTIVE LAYOUT AND TEACHER PINNING
  // ============================================

  const teacher = orderedParticipants.find((participant) => participant.classroomRole === "host");

  const learnerCount = orderedParticipants.filter(
    (participant) => participant.classroomRole !== "host",
  ).length;

  const layout = resolveClassroomLayout(learnerCount, Boolean(teacher), layoutPreference);

  const pinnedTeacherSocketId = layoutPreference === "auto" ? teacher?.socketId : undefined;

  const peersBySocket = new Map(remotePeers.map((peer) => [peer.participant.socketId, peer]));

  const gridStyle = {
    "--learner-rows": Math.max(1, learnerCount),
  } as CSSProperties;

  // ============================================
  // SHARED CONTROL BUTTON STYLES
  // ============================================

  const controlClass =
    "inline-flex min-h-12 min-w-12 shrink-0 items-center justify-center gap-2 rounded-2xl px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-indigo-400 disabled:opacity-50 disabled:cursor-not-allowed";

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      {/* MAIN CLASSROOM AREA */}

      <div className="flex min-h-0 flex-1 flex-col gap-3 lg:flex-row">
        <section
          aria-label="Video stage"
          className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl bg-[#101827]"
        >
          {/* MEDIA ERROR */}

          {errorMessage && (
            <div
              role="alert"
              className="m-2 flex shrink-0 items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-950/70 px-4 py-3 text-sm text-amber-200"
            >
              <AlertCircle size={20} className="shrink-0" />

              <p className="flex-1">{errorMessage}</p>

              <button type="button" onClick={dismissError} aria-label="Dismiss media error">
                <X size={18} />
              </button>
            </div>
          )}

          {/* ADAPTIVE VIDEO GRID */}

          <div className="edu-classroom-viewport">
            <div
              className="edu-classroom-grid"
              data-layout={layout}
              data-small={orderedParticipants.length <= 4}
              data-large={orderedParticipants.length >= 16}
              style={gridStyle}
            >
              {orderedParticipants.map((participant) => {
                const isLocal = participant.socketId === connection.participant.socketId;

                const isTeacher = participant.classroomRole === "host";

                const isPinned = participant.socketId === pinnedTeacherSocketId;

                const peer: ClassroomRemotePeer = peersBySocket.get(participant.socketId) ?? {
                  participant,
                  stream: null,
                  connectionState: "new",
                  isRemoteCameraEnabled: false,
                  errorMessage: null,
                };

                return (
                  <div
                    key={participant.socketId}
                    className={[
                      "edu-classroom-slot",
                      isTeacher ? "edu-classroom-slot--teacher" : "",
                      isPinned ? "edu-classroom-slot--pinned" : "",
                    ].join(" ")}
                  >
                    {isLocal ? (
                      // ====================================
                      // LOCAL PARTICIPANT TILE
                      // ====================================

                      <article className="edu-classroom-tile relative isolate overflow-hidden rounded-2xl border border-indigo-400/40 bg-[#202b40]">
                        {isCameraEnabled ? (
                          <video
                            ref={videoRef}
                            autoPlay
                            muted
                            playsInline
                            className="absolute inset-0 size-full object-contain"
                          />
                        ) : (
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
                            <div className="edu-classroom-avatar flex items-center justify-center rounded-full bg-indigo-500/25 text-2xl font-semibold text-indigo-200">
                              {initials}
                            </div>

                            <span className="edu-classroom-camera-caption text-xs text-slate-300">
                              Camera off
                            </span>
                          </div>
                        )}

                        {/* TEACHER AND PIN BADGES */}

                        <div className="absolute left-2 top-2 flex flex-wrap items-center gap-1">
                          {isTeacher && (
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

                        {/* SELF IDENTIFICATION */}

                        <span className="absolute right-2 top-2 rounded-md bg-black/65 px-2 py-1 text-[10px] text-white">
                          You
                        </span>

                        {/* NAME AND MICROPHONE STATUS */}

                        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/80 to-transparent px-2 pb-2 pt-5">
                          <span className="truncate text-xs font-semibold text-white sm:text-sm">
                            {displayName}
                          </span>

                          <span
                            className="shrink-0 rounded-md bg-black/50 p-1"
                            title={isMicrophoneEnabled ? "Microphone on" : "Microphone muted"}
                          >
                            {isMicrophoneEnabled ? (
                              <Mic size={14} className="text-emerald-300" />
                            ) : (
                              <MicOff size={14} className="text-rose-300" />
                            )}
                          </span>
                        </div>
                      </article>
                    ) : (
                      // ====================================
                      // REMOTE PARTICIPANT TILE
                      // ====================================

                      <ClassroomRemoteVideo peer={peer} isPinned={isPinned} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* WEBRTC CONNECTION STATUS */}

          <div className="shrink-0 border-t border-slate-700/50 px-3 py-2 text-center text-xs text-slate-400">
            {remotePeers.length
              ? `${connectedPeers} of ${remotePeers.length} remote connections active`
              : "Waiting for other participants"}
          </div>
        </section>

        {/* CHAT OR PARTICIPANTS SIDEBAR */}

        {sidebar}
      </div>

      {/* ============================================
          CLASSROOM CONTROL BAR
          ============================================ */}

      <footer
        aria-label="Classroom controls"
        className="flex shrink-0 flex-wrap items-center justify-center gap-2 rounded-2xl border border-slate-700/60 bg-[#151e30] px-2 py-2 sm:gap-3 sm:px-4"
      >
        {/* MICROPHONE CONTROL */}

        <button
          type="button"
          className={`${controlClass} ${
            isMicrophoneEnabled
              ? "bg-slate-700 text-white hover:bg-slate-600"
              : "bg-rose-500/20 text-rose-200 hover:bg-rose-500/30"
          }`}
          onClick={() => {
            void toggleMicrophone();
          }}
          disabled={isMicrophoneLoading}
          aria-pressed={isMicrophoneEnabled}
          aria-label={isMicrophoneEnabled ? "Mute microphone" : "Unmute microphone"}
          title={isMicrophoneEnabled ? "Mute microphone" : "Unmute microphone"}
        >
          {isMicrophoneLoading ? (
            <Loader2 size={20} className="animate-spin" />
          ) : isMicrophoneEnabled ? (
            <Mic size={20} />
          ) : (
            <MicOff size={20} />
          )}

          <span className="hidden sm:inline">Mic</span>
        </button>

        {/* CAMERA CONTROL */}

        <button
          type="button"
          className={`${controlClass} ${
            isCameraEnabled
              ? "bg-slate-700 text-white hover:bg-slate-600"
              : "bg-rose-500/20 text-rose-200 hover:bg-rose-500/30"
          }`}
          onClick={() => {
            void toggleCamera();
          }}
          disabled={isCameraLoading}
          aria-pressed={isCameraEnabled}
          aria-label={isCameraEnabled ? "Turn camera off" : "Turn camera on"}
          title={isCameraEnabled ? "Turn camera off" : "Turn camera on"}
        >
          {isCameraLoading ? (
            <Loader2 size={20} className="animate-spin" />
          ) : isCameraEnabled ? (
            <Video size={20} />
          ) : (
            <VideoOff size={20} />
          )}

          <span className="hidden sm:inline">Camera</span>
        </button>

        {/* CONTROL SEPARATOR */}

        <span aria-hidden="true" className="hidden h-7 w-px bg-slate-600 sm:block" />

        {/* SPOTLIGHT / GALLERY CONTROL */}

        <button
          type="button"
          className={`${controlClass} ${
            layoutPreference === "auto"
              ? "bg-indigo-500/25 text-indigo-200 hover:bg-indigo-500/35"
              : "bg-slate-700/60 text-slate-200 hover:bg-slate-700"
          }`}
          onClick={() =>
            setLayoutPreference((previous) => (previous === "auto" ? "gallery" : "auto"))
          }
          aria-pressed={layoutPreference === "auto"}
          aria-label={
            layoutPreference === "auto"
              ? "Unpin teacher and switch to gallery"
              : "Pin teacher and switch to adaptive layout"
          }
          title={
            layoutPreference === "auto" ? "Switch to gallery" : "Pin teacher (automatic layout)"
          }
        >
          {layoutPreference === "auto" ? <Pin size={20} /> : <LayoutGrid size={20} />}

          <span className="hidden sm:inline">
            {layoutPreference === "auto" ? "Spotlight" : "Gallery"}
          </span>
        </button>

        {/* PARTICIPANTS CONTROL */}

        <button
          type="button"
          className={`${controlClass} ${
            activePanel === "participants"
              ? "bg-indigo-500/25 text-indigo-200"
              : "bg-slate-700/60 text-slate-200 hover:bg-slate-700"
          }`}
          onClick={() => onTogglePanel("participants")}
          aria-expanded={activePanel === "participants"}
          aria-label={`Participants (${participantCount})`}
          title="Participants"
        >
          <UsersRound size={20} />

          <span>{participantCount}</span>
        </button>

        {/* CHAT CONTROL */}

        <button
          type="button"
          className={`${controlClass} ${
            activePanel === "chat"
              ? "bg-indigo-500/25 text-indigo-200"
              : "bg-slate-700/60 text-slate-200 hover:bg-slate-700"
          }`}
          onClick={() => onTogglePanel("chat")}
          aria-expanded={activePanel === "chat"}
          aria-label="Classroom chat"
          title="Classroom chat"
        >
          <MessageSquare size={20} />

          <span className="hidden sm:inline">Chat</span>
        </button>

        {/* LEAVE CLASSROOM CONTROL */}

        <Link
          to={backPath}
          className={`${controlClass} bg-rose-600 text-white hover:bg-rose-500`}
          aria-label="Leave classroom"
          title="Leave classroom"
        >
          <LogOut size={20} />

          <span className="hidden sm:inline">Leave</span>
        </Link>
      </footer>
    </div>
  );
}
