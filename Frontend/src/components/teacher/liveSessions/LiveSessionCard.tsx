import { CalendarDays, Clock, Globe, Users, Video, Pencil, Eye } from "lucide-react";

import { Link } from "react-router-dom";

import LiveSessionStatusBadge from "./LiveSessionStatusBadge";

import { canEditLiveSession } from "../../../utils/liveSessionStatus";

import type { LiveSession } from "../../../types/liveSession";

interface LiveSessionCardProps {
  session: LiveSession;
}

// ============================================
// FORMATTERS
// ============================================

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const timeFormatter = new Intl.DateTimeFormat("en-IN", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const priceFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

// ============================================
// LIVE SESSION CARD
// ============================================

export default function LiveSessionCard({ session }: LiveSessionCardProps) {
  const scheduledStart = new Date(session.scheduledStartAt);

  const occupiedSeats = session.reservedSeats + session.confirmedSeats;

  const occupancyPercentage =
    session.maxParticipants > 0
      ? Math.min(100, Math.max(0, (occupiedSeats / session.maxParticipants) * 100))
      : 0;

  const isEditable = canEditLiveSession(session);

  return (
    <article
      className="
        flex h-full flex-col
        overflow-hidden rounded-xl
        border border-slate-800
        bg-slate-900 transition
        hover:border-slate-700
      "
    >
      {/* CARD CONTENT */}

      <div className="flex flex-1 flex-col p-5">
        {/* SESSION ICON AND STATUS */}

        <div className="mb-4 flex items-center justify-between">
          <div
            className="
              flex h-11 w-11
              items-center justify-center
              rounded-xl bg-blue-500/10
              text-blue-400
            "
          >
            <Video size={22} />
          </div>

          <LiveSessionStatusBadge status={session.status} />
        </div>

        {/* TITLE AND DESCRIPTION */}

        <div className="mb-5">
          <h3 className="line-clamp-2 text-lg font-semibold text-white">{session.title}</h3>

          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-400">
            {session.description}
          </p>
        </div>

        {/* SESSION INFORMATION */}

        <div className="grid grid-cols-2 gap-4 text-sm text-slate-300">
          <div className="flex items-start gap-2">
            <CalendarDays size={17} className="mt-0.5 shrink-0 text-slate-500" />

            <div>
              <p>{dateFormatter.format(scheduledStart)}</p>

              <p className="mt-1 text-xs text-slate-500">{timeFormatter.format(scheduledStart)}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Clock size={17} className="shrink-0 text-slate-500" />

            <span>{session.durationMinutes} minutes</span>
          </div>

          <div className="flex items-center gap-2">
            <Globe size={17} className="shrink-0 text-slate-500" />

            <span className="truncate">{session.language}</span>
          </div>

          <div className="flex items-center gap-2">
            <Users size={17} className="shrink-0 text-slate-500" />

            <span>{session.maxParticipants} seats</span>
          </div>
        </div>

        {/* SEAT AVAILABILITY */}

        <div className="mt-auto pt-6">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="text-slate-400">Seat occupancy</span>

            <span className="font-medium text-slate-200">
              {occupiedSeats} / {session.maxParticipants}
            </span>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-blue-500 transition-all"
              style={{
                width: `${occupancyPercentage}%`,
              }}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>{session.confirmedSeats} confirmed</span>

            <span>{session.reservedSeats} reserved</span>
          </div>
        </div>
      </div>

      {/* CARD FOOTER */}

      <div className="space-y-4 border-t border-slate-800 px-5 py-4">
        <div>
          <p className="text-xs text-slate-500">Session price</p>

          <p className="mt-1 text-xl font-semibold text-white">
            {priceFormatter.format(session.price / 100)}
          </p>
        </div>

        {/* SESSION ACTIONS */}

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/teacher/live-sessions/${session.liveSessionId}`}
            className="
              inline-flex flex-1 items-center
              justify-center gap-2
              rounded-md bg-blue-500
              px-3 py-2 text-sm
              font-medium text-white
              transition hover:bg-blue-600
            "
          >
            <Eye size={16} />
            View Details
          </Link>

          {isEditable && (
            <Link
              to={`/teacher/live-sessions/${session.liveSessionId}/edit`}
              className="
                inline-flex flex-1 items-center
                justify-center gap-2
                rounded-md bg-slate-800
                px-3 py-2 text-sm
                font-medium text-slate-200
                transition hover:bg-slate-700
              "
            >
              <Pencil size={15} />
              Edit
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
