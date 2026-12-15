import { useState } from "react";

import { CalendarDays, Clock, Globe, Users, Video, UserRound, CheckCircle2 } from "lucide-react";

import type { PublicLiveSession } from "../../types/learnerLiveSession";

interface PublicLiveSessionDetailsProps {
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

function formatDateTime(value: string): string {
  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "Unavailable";
  }

  return dateTimeFormatter.format(date);
}

// ============================================
// SESSION THUMBNAIL
// ============================================

interface DetailsThumbnailProps {
  thumbnailUrl: string | null;

  title: string;
}

function DetailsThumbnail({ thumbnailUrl, title }: DetailsThumbnailProps) {
  const [hasImageError, setHasImageError] = useState(false);

  if (!thumbnailUrl || hasImageError) {
    return (
      <div className="flex aspect-video items-center justify-center bg-indigo-50">
        <Video size={56} className="text-indigo-400" />
      </div>
    );
  }

  return (
    <img
      src={thumbnailUrl}
      alt={title}
      onError={() => {
        setHasImageError(true);
      }}
      className="aspect-video w-full object-cover"
    />
  );
}

// ============================================
// SESSION TEXT LIST
// ============================================

interface SessionTextListProps {
  title: string;

  items: string[];

  emptyMessage: string;
}

function SessionTextList({ title, items, emptyMessage }: SessionTextListProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6">
      <h2 className="mb-4 text-lg font-semibold text-slate-900">{title}</h2>

      {items.length === 0 ? (
        <p className="text-sm text-slate-500">{emptyMessage}</p>
      ) : (
        <ul className="space-y-3">
          {items.map((item, index) => (
            <li
              key={`${index}-${item}`}
              className="flex items-start gap-3 text-sm leading-relaxed text-slate-600"
            >
              <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-500" />

              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ============================================
// PUBLIC LIVE SESSION DETAILS
// ============================================

export default function PublicLiveSessionDetails({ session }: PublicLiveSessionDetailsProps) {
  const teacherName = session.teacher
    ? `${session.teacher.firstName} ${session.teacher.lastName}`.trim()
    : "";

  return (
    <div className="space-y-6">
      {/* MAIN SESSION INFORMATION */}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <DetailsThumbnail
          key={session.thumbnailUrl}
          thumbnailUrl={session.thumbnailUrl}
          title={session.title}
        />

        <div className="p-6">
          {session.category && (
            <p className="mb-3 text-sm font-medium text-indigo-600">{session.category.name}</p>
          )}

          <h1 className="wrap-break-word text-3xl font-bold text-slate-900">{session.title}</h1>

          <div className="mt-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
              <UserRound size={20} />
            </div>

            <div>
              <p className="text-xs text-slate-500">Session Teacher</p>

              <p className="text-sm font-medium text-slate-800">
                {teacherName || "Teacher information unavailable"}
              </p>
            </div>
          </div>

          <p className="mt-5 whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-slate-600">
            {session.description}
          </p>
        </div>
      </section>

      {/* SCHEDULING INFORMATION */}

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="mb-5 text-lg font-semibold text-slate-900">Session Information</h2>

        <div className="grid gap-5 sm:grid-cols-2">
          {/* SCHEDULED START */}

          <div className="flex items-start gap-3">
            <CalendarDays size={20} className="mt-1 shrink-0 text-indigo-500" />

            <div>
              <p className="text-xs text-slate-500">Scheduled Start</p>

              <p className="mt-1 text-sm font-medium text-slate-800">
                {formatDateTime(session.scheduledStartAt)}
              </p>
            </div>
          </div>

          {/* SCHEDULED END */}

          <div className="flex items-start gap-3">
            <CalendarDays size={20} className="mt-1 shrink-0 text-indigo-500" />

            <div>
              <p className="text-xs text-slate-500">Scheduled End</p>

              <p className="mt-1 text-sm font-medium text-slate-800">
                {formatDateTime(session.scheduledEndAt)}
              </p>
            </div>
          </div>

          {/* DURATION */}

          <div className="flex items-start gap-3">
            <Clock size={20} className="mt-1 shrink-0 text-indigo-500" />

            <div>
              <p className="text-xs text-slate-500">Duration</p>

              <p className="mt-1 text-sm font-medium text-slate-800">
                {session.durationMinutes} minutes
              </p>
            </div>
          </div>

          {/* LANGUAGE */}

          <div className="flex items-start gap-3">
            <Globe size={20} className="mt-1 shrink-0 text-indigo-500" />

            <div>
              <p className="text-xs text-slate-500">Language</p>

              <p className="mt-1 text-sm font-medium text-slate-800">{session.language}</p>
            </div>
          </div>

          {/* CAPACITY */}

          <div className="flex items-start gap-3">
            <Users size={20} className="mt-1 shrink-0 text-indigo-500" />

            <div>
              <p className="text-xs text-slate-500">Maximum Participants</p>

              <p className="mt-1 text-sm font-medium text-slate-800">
                {session.maxParticipants} learners
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* LEARNING OBJECTIVES */}

      <SessionTextList
        title="What You Will Learn"
        items={session.objectives}
        emptyMessage="No learning objectives specified."
      />

      {/* REQUIREMENTS */}

      <SessionTextList
        title="Requirements"
        items={session.requirements}
        emptyMessage="No prerequisites specified."
      />
    </div>
  );
}
