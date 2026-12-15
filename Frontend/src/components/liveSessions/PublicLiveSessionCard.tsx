import { useState } from "react";

import { CalendarDays, Clock, Globe, Users, UserRound, Video } from "lucide-react";

import type { PublicLiveSession } from "../../types/learnerLiveSession";

// ============================================
// CARD PROPS
// ============================================

interface PublicLiveSessionCardProps {
  session: PublicLiveSession;
}

// ============================================
// FORMATTERS
// ============================================

const dateTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const priceFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",

  currency: "INR",
});

function formatDateTime(value: string): string {
  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "Schedule unavailable";
  }

  return dateTimeFormatter.format(date);
}

// ============================================
// SESSION THUMBNAIL
// ============================================

interface SessionThumbnailProps {
  thumbnailUrl: string | null;

  title: string;
}

function SessionThumbnail({ thumbnailUrl, title }: SessionThumbnailProps) {
  const [hasImageError, setHasImageError] = useState(false);

  if (!thumbnailUrl || hasImageError) {
    return (
      <div className="flex aspect-video items-center justify-center bg-indigo-50">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
          <Video size={32} />
        </div>
      </div>
    );
  }

  return (
    <img
      src={thumbnailUrl}
      alt={title}
      loading="lazy"
      onError={() => {
        setHasImageError(true);
      }}
      className="aspect-video w-full object-cover"
    />
  );
}

// ============================================
// PUBLIC LIVE SESSION CARD
// ============================================

export default function PublicLiveSessionCard({ session }: PublicLiveSessionCardProps) {
  const teacherName = session.teacher
    ? `${session.teacher.firstName} ${session.teacher.lastName}`.trim()
    : "";

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:border-indigo-200 hover:shadow-md">
      {/* SESSION THUMBNAIL */}

      <div className="relative">
        <SessionThumbnail
          key={session.thumbnailUrl}
          thumbnailUrl={session.thumbnailUrl}
          title={session.title}
        />

        {/* AVAILABILITY STATUS */}

        {session.isSoldOut && (
          <span className="absolute right-3 top-3 rounded-full bg-red-600 px-3 py-1 text-xs font-semibold text-white">
            Sold Out
          </span>
        )}
      </div>

      {/* CARD CONTENT */}

      <div className="flex flex-1 flex-col p-5">
        {/* CATEGORY */}

        {session.category && (
          <p className="mb-2 text-xs font-medium text-indigo-600">{session.category.name}</p>
        )}

        {/* SESSION TITLE */}

        <h2 className="line-clamp-2 text-lg font-semibold text-slate-900">{session.title}</h2>

        {/* SESSION DESCRIPTION */}

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-500">
          {session.description}
        </p>

        {/* TEACHER INFORMATION */}

        <div className="mt-4 flex items-center gap-2 text-sm text-slate-600">
          <UserRound size={16} className="shrink-0 text-slate-400" />

          <span>{teacherName || "Teacher information unavailable"}</span>
        </div>

        {/* SESSION INFORMATION */}

        <div className="mt-5 space-y-3 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <CalendarDays size={16} className="shrink-0 text-slate-400" />

            <span>{formatDateTime(session.scheduledStartAt)}</span>
          </div>

          <div className="flex items-center gap-2">
            <Clock size={16} className="shrink-0 text-slate-400" />

            <span>{session.durationMinutes} minutes</span>
          </div>

          <div className="flex items-center gap-2">
            <Globe size={16} className="shrink-0 text-slate-400" />

            <span>{session.language}</span>
          </div>
        </div>

        {/* SEAT AVAILABILITY */}

        <div className="mt-auto pt-5">
          <div
            className={`
              inline-flex items-center gap-2
              rounded-full px-3 py-1.5
              text-xs font-medium

              ${session.isSoldOut ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-700"}
            `}
          >
            <Users size={15} />

            {session.isSoldOut ? "No seats available" : `${session.availableSeats} seats available`}
          </div>
        </div>
      </div>

      {/* PRICING */}

      <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4">
        <div>
          <p className="text-xs text-slate-500">Session price</p>

          <p className="mt-1 text-xl font-bold text-slate-900">
            {priceFormatter.format(session.price / 100)}
          </p>
        </div>
      </div>
    </article>
  );
}
