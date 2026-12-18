import { Crown, UserRound, UsersRound } from "lucide-react";

import type { ClassroomParticipant } from "../../../types/classroomSocket";

interface ClassroomParticipantListProps {
  participants: ClassroomParticipant[];
  currentSocketId: string;
}

// ============================================
// CLASSROOM PARTICIPANT LIST
// ============================================

export default function ClassroomParticipantList({
  participants,
  currentSocketId,
}: ClassroomParticipantListProps) {
  return (
    <aside className="min-w-0">
      {/* ============================================
          PARTICIPANT LIST HEADER
          ============================================ */}

      <div className="flex items-center justify-between gap-3 border-b border-slate-800 p-5">
        <div className="flex items-center gap-2">
          <UsersRound size={20} className="text-indigo-400" />

          <h2 className="font-semibold text-white">Participants</h2>
        </div>

        <span className="rounded-full bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-300">
          {participants.length}
        </span>
      </div>

      {/* ============================================
          PARTICIPANT LISTING
          ============================================ */}

      <div className="space-y-2 p-3">
        {participants.map((participant) => {
          const isCurrentParticipant = participant.socketId === currentSocketId;

          const isHost = participant.classroomRole === "host";

          return (
            <div
              key={participant.socketId}
              className="
                flex items-center gap-3
                rounded-xl p-3
                hover:bg-slate-800
              "
            >
              {/* PARTICIPANT AVATAR */}

              <div
                className={`
                  flex h-10 w-10 shrink-0
                  items-center justify-center
                  rounded-full
                  ${isHost ? "bg-indigo-500/10 text-indigo-400" : "bg-slate-800 text-slate-400"}
                `}
              >
                {isHost ? <Crown size={20} /> : <UserRound size={20} />}
              </div>

              {/* PARTICIPANT IDENTITY */}

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">
                  {participant.displayName}

                  {isCurrentParticipant && (
                    <span className="ml-1 text-xs text-slate-400">(You)</span>
                  )}
                </p>

                <p className={`mt-1 text-xs ${isHost ? "text-indigo-400" : "text-slate-500"}`}>
                  {isHost ? "Host" : "Participant"}
                </p>
              </div>

              {/* CONNECTED INDICATOR */}

              <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
            </div>
          );
        })}

        {/* EMPTY STATE */}

        {participants.length === 0 && (
          <p className="p-4 text-center text-sm text-slate-500">No connected participants.</p>
        )}
      </div>
    </aside>
  );
}
