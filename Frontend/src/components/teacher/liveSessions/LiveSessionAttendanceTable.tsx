import { Clock, UserRound } from "lucide-react";

import type { LiveSessionAttendance } from "../../../types/liveSession";

// ============================================
// COMPONENT PROPS
// ============================================

interface LiveSessionAttendanceTableProps {
  attendance: LiveSessionAttendance[];
}

// ============================================
// DATE FORMATTER
// ============================================

const dateTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

function formatDateTime(value: string | null): string {
  if (!value) {
    return "Not recorded";
  }

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "Not recorded";
  }

  return dateTimeFormatter.format(date);
}

// ============================================
// ATTENDANCE DURATION FORMATTER
// ============================================

function formatAttendanceDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) {
    return "Unavailable";
  }

  const seconds = Math.floor(totalSeconds);

  const hours = Math.floor(seconds / 3600);

  const minutes = Math.floor((seconds % 3600) / 60);

  const remainingSeconds = seconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m ${remainingSeconds}s`;
  }

  if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  }

  return `${remainingSeconds}s`;
}

// ============================================
// ATTENDANCE TABLE
// ============================================

export default function LiveSessionAttendanceTable({
  attendance,
}: LiveSessionAttendanceTableProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead className="border-b border-slate-800 bg-slate-800/50">
            <tr>
              <th scope="col" className="px-6 py-4 font-medium text-slate-400">
                Participant
              </th>

              <th scope="col" className="px-6 py-4 font-medium text-slate-400">
                First Joined
              </th>

              <th scope="col" className="px-6 py-4 font-medium text-slate-400">
                Last Left
              </th>

              <th scope="col" className="px-6 py-4 font-medium text-slate-400">
                Recorded Duration
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-800">
            {attendance.map((participant) => (
              <tr key={participant.attendanceId} className="transition hover:bg-slate-800/40">
                {/* PARTICIPANT */}

                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-500/10 text-blue-400">
                      <UserRound size={19} />
                    </div>

                    <span className="font-medium text-white">{participant.participantName}</span>
                  </div>
                </td>

                {/* FIRST JOINED */}

                <td className="whitespace-nowrap px-6 py-4 text-slate-300">
                  {formatDateTime(participant.firstJoinedAt)}
                </td>

                {/* LAST LEFT */}

                <td className="whitespace-nowrap px-6 py-4 text-slate-300">
                  {formatDateTime(participant.lastLeftAt)}
                </td>

                {/* RECORDED DURATION */}

                <td className="whitespace-nowrap px-6 py-4">
                  <div className="flex items-center gap-2 font-medium text-emerald-400">
                    <Clock size={16} />

                    {formatAttendanceDuration(participant.totalDurationSeconds)}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
