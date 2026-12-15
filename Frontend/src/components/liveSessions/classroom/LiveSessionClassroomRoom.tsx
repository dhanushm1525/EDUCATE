import { Link } from "react-router-dom";

import { AlertCircle, CheckCircle2, Loader2, LogOut, RefreshCw, Video } from "lucide-react";

import { useClassroomSocket } from "../../../hooks/useClassroomSocket";

import ClassroomParticipantList from "./ClassroomParticipantList";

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
              className="
                rounded-lg border border-slate-700
                px-4 py-2.5 text-sm font-semibold
                text-slate-300 hover:bg-slate-800
              "
            >
              Go Back
            </Link>

            <button
              type="button"
              onClick={onRetry}
              className="
                inline-flex items-center gap-2
                rounded-lg bg-indigo-600
                px-4 py-2.5 text-sm font-semibold
                text-white hover:bg-indigo-500
              "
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
            className="
              mt-6 inline-flex items-center gap-2
              rounded-lg bg-indigo-600 px-5 py-2.5
              text-sm font-semibold text-white
              hover:bg-indigo-500
            "
          >
            <LogOut size={17} />
            Return to Live Sessions
          </Link>
        </section>
      </div>
    );
  }

  // ============================================
  // JOINED CLASSROOM
  // ============================================

  if (connection.status !== "joined") {
    return null;
  }

  const isHost = connection.participant.classroomRole === "host";

  const hostPresent = connection.participants.some(
    (participant) => participant.classroomRole === "host",
  );

  return (
    <div className="space-y-6">
      {/* Classroom information */}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">{access.title}</h2>

          <div className="mt-2 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 text-sm text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Connected
            </span>

            <span className="rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-400">
              {isHost ? "Host" : "Participant"}
            </span>
          </div>
        </div>

        <Link
          to={backPath}
          className="
            inline-flex items-center gap-2
            rounded-lg bg-red-600 px-4 py-2.5
            text-sm font-semibold text-white
            hover:bg-red-500
          "
        >
          <LogOut size={17} />
          Leave Classroom
        </Link>
      </div>

      {/* Host availability */}

      {!hostPresent && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <p className="text-sm text-amber-300">
            The host is not currently connected. Please wait for the teacher to join.
          </p>
        </div>
      )}

      {/* Classroom workspace */}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Media workspace */}

        <section className="flex min-h-[440px] flex-col items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-800">
            <Video size={40} className="text-slate-500" />
          </div>

          <h3 className="mt-5 text-lg font-semibold text-white">Classroom Connected</h3>

          <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
            You have successfully joined the classroom. Audio and video integration is not available
            yet.
          </p>

          <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-4 py-2 text-sm text-emerald-400">
            <CheckCircle2 size={16} />
            Room membership active
          </div>
        </section>

        {/* Participant listing */}

        <ClassroomParticipantList
          participants={connection.participants}
          currentSocketId={connection.participant.socketId}
        />
      </div>
    </div>
  );
}
