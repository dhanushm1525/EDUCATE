import { useState } from "react";

import { Link } from "react-router-dom";

import { CalendarDays, Clock, Globe, Users, UserRound, Video, Eye } from "lucide-react";

import type { PublicLiveSession } from "../../types/learnerLiveSession";

interface PublicLiveSessionCardProps {
  session: PublicLiveSession;
  detailsPath: string;
}

interface SessionThumbnailProps {
  thumbnailUrl: string | null;
  title: string;
}

// ============================================
// FORMATTERS
// ============================================

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const priceFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

// ============================================
// SESSION THUMBNAIL
// ============================================

function SessionThumbnail({ thumbnailUrl, title }: SessionThumbnailProps) {
  const [hasError, setHasError] = useState(false);

  if (!thumbnailUrl || hasError) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-indigo-50">
        <Video className="h-14 w-14 text-indigo-300" />
      </div>
    );
  }

  return (
    <img
      src={thumbnailUrl}
      alt={title}
      loading="lazy"
      onError={() => setHasError(true)}
      className="h-full w-full object-cover"
    />
  );
}

// ============================================
// PUBLIC LIVE SESSION CARD
// ============================================

export default function PublicLiveSessionCard({
  session,
  detailsPath,
}: PublicLiveSessionCardProps) {
  const teacherName = session.teacher
    ? `${session.teacher.firstName} ${session.teacher.lastName}`.trim()
    : "Instructor";

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      {/* Thumbnail */}

      <div className="relative aspect-video overflow-hidden bg-slate-100">
        <SessionThumbnail
          key={session.thumbnailUrl}
          thumbnailUrl={session.thumbnailUrl}
          title={session.title}
        />

        <div className="absolute left-3 top-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white">
            <Video size={13} />
            Live Session
          </span>
        </div>

        {session.isSoldOut && (
          <span className="absolute right-3 top-3 rounded-full bg-red-600 px-3 py-1.5 text-xs font-semibold text-white">
            Sold Out
          </span>
        )}
      </div>

      {/* Session information */}

      <div className="flex flex-1 flex-col p-5">
        {session.category && (
          <span className="mb-2 w-fit rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
            {session.category.name}
          </span>
        )}

        <h2 className="line-clamp-2 text-lg font-bold text-slate-900">{session.title}</h2>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-500">
          {session.description}
        </p>

        {/* Teacher information */}

        <div className="mt-4 flex items-center gap-2 text-sm font-medium text-slate-700">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100">
            {session.teacher?.profileImageUrl ? (
              <img
                src={session.teacher.profileImageUrl}
                alt={teacherName}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            ) : (
              <UserRound size={17} className="text-slate-500" />
            )}
          </div>

          <span className="truncate">{teacherName}</span>
        </div>

        {/* Schedule and availability */}

        <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm text-slate-600">
          <div className="flex items-center gap-2.5">
            <CalendarDays size={16} className="shrink-0 text-indigo-500" />

            <span>{dateFormatter.format(new Date(session.scheduledStartAt))}</span>
          </div>

          <div className="flex items-center gap-2.5">
            <Clock size={16} className="shrink-0 text-indigo-500" />

            <span>{session.durationMinutes} minutes</span>
          </div>

          <div className="flex items-center gap-2.5">
            <Globe size={16} className="shrink-0 text-indigo-500" />

            <span>{session.language}</span>
          </div>

          <div className="flex items-center gap-2.5">
            <Users size={16} className="shrink-0 text-indigo-500" />

            <span
              className={
                session.isSoldOut ? "font-medium text-red-600" : "font-medium text-emerald-600"
              }
            >
              {session.isSoldOut
                ? "No seats available"
                : `${session.availableSeats} seats available`}
            </span>
          </div>
        </div>

        {/* Price and details action */}

        <div className="mt-auto pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <div>
              <p className="text-xs text-slate-500">Session price</p>

              <p className="text-xl font-bold text-slate-900">
                {priceFormatter.format(session.price / 100)}
              </p>
            </div>

            <Link
              to={detailsPath}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              <Eye size={16} />
              View Details
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
