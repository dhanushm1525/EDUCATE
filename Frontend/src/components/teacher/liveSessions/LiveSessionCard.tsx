import { CalendarDays, Clock, Globe, Users, Video } from "lucide-react";

import type { LiveSession } from "../../../types/liveSession";

import LiveSessionStatusBadge from "./LiveSessionStatusBadge";

interface LiveSessionCardProps {
  session: LiveSession;
}

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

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

export default function LiveSessionCard({ session }: LiveSessionCardProps) {
  const scheduledStart = new Date(session.scheduledStartAt);

  const occupiedSeats = session.confirmedSeats + session.reservedSeats;

  const occupancyPercentage =
    session.maxParticipants > 0
      ? Math.min(100, Math.max(0, (occupiedSeats / session.maxParticipants) * 100))
      : 0;

  return (
    <article
      className="
        flex h-full min-w-0 flex-col overflow-hidden
        rounded-xl border border-slate-800
        bg-slate-900 transition
        hover:border-slate-700
      "
    >
      {/* Session header */}

      <div
        className="
          flex items-center justify-between gap-3
          border-b border-slate-800 p-5
        "
      >
        <div
          className="
            flex h-10 w-10 items-center justify-center
            rounded-lg bg-indigo-500/10 text-indigo-400
          "
        >
          <Video size={20} />
        </div>

        <LiveSessionStatusBadge status={session.status} />
      </div>

      {/* Session information */}

      <div className="flex flex-1 flex-col p-5">
        <h2
          className="
            line-clamp-2 break-words
            text-lg font-semibold text-white
          "
          title={session.title}
        >
          {session.title}
        </h2>

        <p
          className="
            mt-2 line-clamp-2 break-words
            text-sm leading-relaxed text-slate-400
          "
        >
          {session.description}
        </p>

        <div
          className="
            mt-5 space-y-3
            text-sm text-slate-400
          "
        >
          <div className="flex items-center gap-2">
            <CalendarDays size={16} className="shrink-0" />

            <span>
              {dateFormatter.format(scheduledStart)}
              {" · "}
              {timeFormatter.format(scheduledStart)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Clock size={16} className="shrink-0" />

            <span>{session.durationMinutes} minutes</span>
          </div>

          <div className="flex items-center gap-2">
            <Globe size={16} className="shrink-0" />

            <span>{session.language}</span>
          </div>
        </div>

        {/* Booking capacity */}

        <div className="mt-auto pt-6">
          <div
            className="
              flex items-center justify-between gap-2
              text-sm
            "
          >
            <span
              className="
                flex items-center gap-2 text-slate-400
              "
            >
              <Users size={16} />
              Seats occupied
            </span>

            <span className="font-medium text-slate-200">
              {occupiedSeats} / {session.maxParticipants}
            </span>
          </div>

          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="
                h-full rounded-full
                bg-indigo-500 transition-all
              "
              style={{
                width: `${occupancyPercentage}%`,
              }}
              role="progressbar"
              aria-label="Seats occupied"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(occupancyPercentage)}
            />
          </div>

          <div
            className="
              mt-2 flex flex-wrap justify-between gap-1
              text-xs text-slate-500
            "
          >
            <span>{session.confirmedSeats} confirmed</span>

            <span>{session.reservedSeats} reserved</span>
          </div>
        </div>
      </div>

      {/* Pricing */}

      <div
        className="
          flex items-center justify-between
          border-t border-slate-800 px-5 py-4
        "
      >
        <span className="text-xs text-slate-400">Session price</span>

        <span className="text-lg font-semibold text-white">
          {currencyFormatter.format(session.price / 100)}
        </span>
      </div>
    </article>
  );
}
