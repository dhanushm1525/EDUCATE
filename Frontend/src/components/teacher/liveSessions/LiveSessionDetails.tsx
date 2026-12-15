import type { ReactNode } from "react";

import {
  CalendarDays,
  Clock,
  Globe,
  Users,
  IndianRupee,
  CheckCircle2,
  ListChecks,
  BookOpen,
} from "lucide-react";

import type { LiveSession } from "../../../types/liveSession";

interface LiveSessionDetailsProps {
  session: LiveSession;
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
    return "Unavailable";
  }

  return dateTimeFormatter.format(date);
}

// ============================================
// REUSABLE INFORMATION ITEM
// ============================================

interface InformationItemProps {
  label: string;

  value: ReactNode;

  icon: ReactNode;
}

function InformationItem({ label, value, icon }: InformationItemProps) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
      <div className="flex items-center gap-2 text-sm text-slate-400">
        {icon}

        <span>{label}</span>
      </div>

      <div className="mt-3 font-semibold text-white">{value}</div>
    </div>
  );
}

// ============================================
// TEXT LIST
// ============================================

interface SessionTextListProps {
  title: string;

  items: string[];

  emptyMessage: string;

  icon: ReactNode;
}

function SessionTextList({ title, items, emptyMessage, icon }: SessionTextListProps) {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
      <div className="mb-4 flex items-center gap-3">
        <span className="text-blue-400">{icon}</span>

        <h2 className="text-lg font-semibold text-white">{title}</h2>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-slate-400">{emptyMessage}</p>
      ) : (
        <ul className="space-y-3">
          {items.map((item, index) => (
            <li
              key={`${index}-${item}`}
              className="flex items-start gap-3 text-sm leading-relaxed text-slate-300"
            >
              <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-400" />

              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ============================================
// LIVE SESSION DETAILS
// ============================================

export default function LiveSessionDetails({ session }: LiveSessionDetailsProps) {
  const occupiedSeats = session.reservedSeats + session.confirmedSeats;

  const occupancyPercentage =
    session.maxParticipants > 0
      ? Math.min(100, Math.max(0, (occupiedSeats / session.maxParticipants) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {/* SESSION INFORMATION */}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <InformationItem
          label="Scheduled start"
          value={formatDateTime(session.scheduledStartAt)}
          icon={<CalendarDays size={17} />}
        />

        <InformationItem
          label="Scheduled end"
          value={formatDateTime(session.scheduledEndAt)}
          icon={<CalendarDays size={17} />}
        />

        <InformationItem
          label="Duration"
          value={`${session.durationMinutes} minutes`}
          icon={<Clock size={17} />}
        />

        <InformationItem label="Language" value={session.language} icon={<Globe size={17} />} />

        <InformationItem
          label="Session price"
          value={priceFormatter.format(session.price / 100)}
          icon={<IndianRupee size={17} />}
        />

        <InformationItem
          label="Maximum participants"
          value={session.maxParticipants}
          icon={<Users size={17} />}
        />
      </section>

      {/* SEAT INFORMATION */}

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
        <div className="mb-6 flex items-center gap-3">
          <Users size={22} className="text-blue-400" />

          <h2 className="text-lg font-semibold text-white">Seat Information</h2>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="rounded-lg bg-slate-800/50 p-4">
            <p className="text-sm text-slate-400">Total seats</p>

            <p className="mt-2 text-2xl font-bold text-white">{session.maxParticipants}</p>
          </div>

          <div className="rounded-lg bg-emerald-500/10 p-4">
            <p className="text-sm text-slate-400">Confirmed</p>

            <p className="mt-2 text-2xl font-bold text-emerald-400">{session.confirmedSeats}</p>
          </div>

          <div className="rounded-lg bg-amber-500/10 p-4">
            <p className="text-sm text-slate-400">Reserved</p>

            <p className="mt-2 text-2xl font-bold text-amber-400">{session.reservedSeats}</p>
          </div>

          <div className="rounded-lg bg-blue-500/10 p-4">
            <p className="text-sm text-slate-400">Available</p>

            <p className="mt-2 text-2xl font-bold text-blue-400">{session.availableSeats}</p>
          </div>
        </div>

        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="text-slate-400">Seat occupancy</span>

            <span className="text-slate-200">
              {occupiedSeats} / {session.maxParticipants}
            </span>
          </div>

          <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-blue-500 transition-all"
              style={{
                width: `${occupancyPercentage}%`,
              }}
            />
          </div>
        </div>
      </section>

      {/* ABOUT SESSION */}

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
        <div className="mb-4 flex items-center gap-3">
          <BookOpen size={22} className="text-blue-400" />

          <h2 className="text-lg font-semibold text-white">About This Session</h2>
        </div>

        <p className="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-slate-300">
          {session.description}
        </p>
      </section>

      {/* OBJECTIVES AND REQUIREMENTS */}

      <div className="grid gap-6 lg:grid-cols-2">
        <SessionTextList
          title="Learning Objectives"
          items={session.objectives}
          emptyMessage="No learning objectives added."
          icon={<ListChecks size={22} />}
        />

        <SessionTextList
          title="Requirements"
          items={session.requirements}
          emptyMessage="No prerequisites specified."
          icon={<BookOpen size={22} />}
        />
      </div>

      {/* PUBLICATION INFORMATION */}

      {session.publishedAt && (
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="text-lg font-semibold text-white">Publication Information</h2>

          <p className="mt-3 text-sm text-slate-400">
            Published on{" "}
            <span className="text-slate-200">{formatDateTime(session.publishedAt)}</span>
          </p>
        </section>
      )}

      {/* CANCELLATION INFORMATION */}

      {session.status === "cancelled" && (
        <section className="rounded-xl border border-red-500/20 bg-red-500/5 p-6">
          <h2 className="text-lg font-semibold text-red-400">Session Cancelled</h2>

          {session.cancelledAt && (
            <p className="mt-3 text-sm text-slate-400">
              Cancelled on {formatDateTime(session.cancelledAt)}
            </p>
          )}

          {session.cancellationReason && (
            <p className="mt-3 whitespace-pre-wrap text-sm text-slate-300">
              {session.cancellationReason}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
