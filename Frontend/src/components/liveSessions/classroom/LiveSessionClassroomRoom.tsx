import { useState } from "react";
import { Link } from "react-router-dom";

import { AlertCircle, CheckCircle2, Loader2, LogOut, RefreshCw } from "lucide-react";

import { useClassroomSocket } from "../../../hooks/useClassroomSocket";

import ClassroomParticipantList from "./ClassroomParticipantList";
import ClassroomMediaPanel from "./ClassroomMediaPanel";
import ClassroomChatPanel from "./ClassroomChatPanel";

import type { LiveSessionClassroomAccess } from "../../../types/learnerLiveSession";

interface LiveSessionClassroomRoomProps {
  access: LiveSessionClassroomAccess;
  backPath: string;
  onRetry: () => void;
}

// ============================================
// CLASSROOM ROOM CONTENT
// ============================================

export default function LiveSessionClassroomRoom({
  access,
  backPath,
  onRetry,
}: LiveSessionClassroomRoomProps) {
  const connection = useClassroomSocket(access);

  const [panel, setPanel] = useState<"chat" | "participants" | null>(null);

  // ============================================
  // CONNECTING OR JOINING
  // ============================================

  if (connection.status === "connecting" || connection.status === "joining") {
    return (
      <div
        role="status"
        className="flex min-h-[60vh] flex-col items-center justify-center text-center"
      >
        <Loader2 size={42} className="animate-spin text-indigo-400" />

        <h2 className="mt-5 text-xl font-semibold text-white">
          {connection.status === "connecting" ? "Connecting to Classroom" : "Joining Classroom"}
        </h2>

        <p className="mt-2 text-sm text-slate-400">
          Establishing your authorized classroom connection...
        </p>

        <Link
          to={backPath}
          className="mt-6 rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800"
        >
          Go Back
        </Link>
      </div>
    );
  }

  // ============================================
  // CONNECTION ERROR
  // ============================================

  if (connection.status === "error" || connection.status === "disconnected") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div
          role="alert"
          className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center"
        >
          <AlertCircle size={42} className="mx-auto text-red-400" />

          <h2 className="mt-4 text-xl font-semibold text-white">
            {connection.status === "disconnected"
              ? "Classroom Disconnected"
              : "Unable to Join Classroom"}
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-slate-400">{connection.message}</p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to={backPath}
              className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800"
            >
              Go Back
            </Link>

            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
            >
              <RefreshCw size={16} />
              Reconnect
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============================================
  // CLASSROOM CLOSED
  // ============================================

  if (connection.status === "closed") {
    const isCompleted = connection.closedStatus === "completed";

    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <section
          role="status"
          className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center"
        >
          {isCompleted ? (
            <CheckCircle2 size={46} className="mx-auto text-emerald-400" />
          ) : (
            <AlertCircle size={46} className="mx-auto text-amber-400" />
          )}

          <h2 className="mt-5 text-2xl font-bold text-white">
            {isCompleted ? "Live Session Completed" : "Live Session Cancelled"}
          </h2>

          <p className="mt-3 text-sm text-slate-400">
            {isCompleted
              ? "The teacher has ended this live session."
              : "This live session has been cancelled."}
          </p>

          <Link
            to={backPath}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            <LogOut size={17} />
            Return to Live Sessions
          </Link>
        </section>
      </div>
    );
  }

  // ============================================
  // JOINED CLASSROOM VALIDATION
  // ============================================

  if (connection.status !== "joined") {
    return null;
  }

  // ============================================
  // PARTICIPANT AND HOST INFORMATION
  // ============================================

  const isHost = connection.participant.classroomRole === "host";

  const hostPresent =
    isHost || connection.participants.some((participant) => participant.classroomRole === "host");

  // Ensure the current participant is included
  // in the participant list.

  const participants = connection.participants.some(
    (participant) => participant.socketId === connection.participant.socketId,
  )
    ? connection.participants
    : [connection.participant, ...connection.participants];

  // ============================================
  // SIDEBAR TOGGLE
  // ============================================

  const togglePanel = (next: "chat" | "participants"): void => {
    setPanel((previous) => (previous === next ? null : next));
  };

  // ============================================
  // JOINED CLASSROOM INTERFACE
  // ============================================

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      {/* ============================================
          CLASSROOM CONNECTION STATUS
          ============================================ */}

      <div className="flex shrink-0 items-center justify-between gap-2 px-2 text-xs sm:text-sm">
        <span className="flex items-center gap-2 text-emerald-300" role="status">
          <span className="size-2 rounded-full bg-emerald-400" />
          Connected
        </span>

        {!hostPresent && (
          <span role="status" className="text-center text-amber-300">
            Waiting for teacher
          </span>
        )}

        <span className="text-slate-400">{isHost ? "Host" : "Learner"}</span>
      </div>

      {/* ============================================
          CLASSROOM MEDIA PANEL
          ============================================ */}

      <ClassroomMediaPanel
        connection={connection}
        liveSessionId={access.liveSessionId}
        backPath={backPath}
        participantCount={participants.length}
        activePanel={panel}
        onTogglePanel={togglePanel}
        sidebar={
          <aside
            aria-label="Classroom side panel"
            className={`min-h-0 min-w-0 overflow-hidden rounded-2xl border border-slate-700/60 bg-[#151e30] ${
              panel ? "flex h-[35dvh] shrink-0 flex-col lg:h-auto lg:w-[340px]" : "hidden"
            }`}
          >
            {/* PARTICIPANT SIDEBAR */}

            <div className={panel === "participants" ? "min-h-0 flex-1 overflow-y-auto" : "hidden"}>
              <ClassroomParticipantList
                participants={participants}
                currentSocketId={connection.participant.socketId}
              />
            </div>

            {/* CLASSROOM CHAT SIDEBAR */}

            {/* Keep the chat mounted when hidden
                to preserve messages and drafts. */}

            <div className={panel === "chat" ? "flex min-h-0 flex-1 flex-col" : "hidden"}>
              <ClassroomChatPanel
                socket={connection.socket}
                liveSessionId={access.liveSessionId}
                currentUserId={connection.participant.userId}
                isVisible={panel === "chat"}
              />
            </div>
          </aside>
        }
      />
    </div>
  );
}
