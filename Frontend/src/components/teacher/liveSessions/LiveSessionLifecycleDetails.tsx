import { Clock, PlayCircle, StopCircle, ShieldCheck, type LucideIcon } from "lucide-react";

import type { LiveSession, LiveSessionCompletionStatus } from "../../../types/liveSession";

// ============================================
// COMPONENT PROPS
// ============================================

interface LiveSessionLifecycleDetailsProps {
  session: LiveSession;
}

// ============================================
// COMPLETION STATUS CONFIGURATION
// ============================================

const COMPLETION_STATUS_CONFIG: Record<
  LiveSessionCompletionStatus,
  {
    label: string;
    className: string;
  }
> = {
  not_evaluated: {
    label: "Not Evaluated",
    className: "bg-slate-700 text-slate-300",
  },

  validated: {
    label: "Validated",
    className: "bg-emerald-500/10 text-emerald-400",
  },

  review_required: {
    label: "Review Required",
    className: "bg-amber-500/10 text-amber-400",
  },

  rejected: {
    label: "Rejected",
    className: "bg-red-500/10 text-red-400",
  },
};

// ============================================
// DATE FORMATTER
// ============================================

const dateTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

function formatDateTime(value?: string): string {
  if (!value) {
    return "Not available";
  }

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "Not available";
  }

  return dateTimeFormatter.format(date);
}

// ============================================
// ACTUAL SESSION DURATION
// ============================================

function getActualDuration(startedAt?: string, endedAt?: string): string {
  if (!startedAt || !endedAt) {
    return "Not available";
  }

  const start = new Date(startedAt).getTime();

  const end = new Date(endedAt).getTime();

  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) {
    return "Not available";
  }

  const minutes = Math.floor((end - start) / 60_000);

  if (minutes === 0) {
    return "Less than a minute";
  }

  return `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
}

// ============================================
// LIFECYCLE INFORMATION ITEM
// ============================================

interface LifecycleInformationProps {
  label: string;

  value: string;

  icon: LucideIcon;
}

function LifecycleInformation({ label, value, icon: Icon }: LifecycleInformationProps) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-800/40 p-4">
      <div className="flex items-center gap-2 text-sm text-slate-400">
        <Icon size={17} />

        <span>{label}</span>
      </div>

      <p className="mt-3 font-semibold text-white">{value}</p>
    </div>
  );
}

// ============================================
// LIFECYCLE DETAILS
// ============================================

export default function LiveSessionLifecycleDetails({ session }: LiveSessionLifecycleDetailsProps) {
  const shouldDisplay =
    Boolean(session.startedAt) ||
    Boolean(session.endedAt) ||
    session.status === "live" ||
    session.status === "completed";

  if (!shouldDisplay) {
    return null;
  }

  const completionConfiguration = COMPLETION_STATUS_CONFIG[session.completionStatus];

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
      {/* SECTION HEADER */}

      <div className="mb-6 flex items-center gap-3">
        <Clock size={22} className="text-blue-400" />

        <h2 className="text-lg font-semibold text-white">Session Lifecycle</h2>
      </div>

      {/* ACTUAL TIMING INFORMATION */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <LifecycleInformation
          label="Actual start time"
          value={formatDateTime(session.startedAt)}
          icon={PlayCircle}
        />

        <LifecycleInformation
          label="Actual end time"
          value={
            session.status === "live" ? "Session in progress" : formatDateTime(session.endedAt)
          }
          icon={StopCircle}
        />

        <LifecycleInformation
          label="Actual duration"
          value={
            session.status === "live"
              ? "Session in progress"
              : getActualDuration(
                  session.startedAt,

                  session.endedAt,
                )
          }
          icon={Clock}
        />
      </div>

      {/* COMPLETION VALIDATION */}

      {session.status === "completed" && (
        <div className="mt-6 rounded-lg border border-slate-800 bg-slate-800/40 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck size={20} className="text-blue-400" />

              <h3 className="font-medium text-white">Completion Validation</h3>
            </div>

            <span
              className={`
                rounded-full px-3 py-1
                text-xs font-medium
                ${completionConfiguration.className}
              `}
            >
              {completionConfiguration.label}
            </span>
          </div>

          {session.completionStatus === "not_evaluated" && (
            <p className="mt-3 text-sm text-slate-400">
              This session has ended. Completion has not yet been evaluated.
            </p>
          )}

          {session.completionReason && (
            <p className="mt-3 whitespace-pre-wrap text-sm text-slate-300">
              {session.completionReason}
            </p>
          )}

          {session.completionValidatedAt && (
            <p className="mt-3 text-sm text-slate-400">
              Validation recorded on {formatDateTime(session.completionValidatedAt)}
            </p>
          )}

          {session.earningsReleasedAt && (
            <p className="mt-3 text-sm text-emerald-400">
              Earnings released on {formatDateTime(session.earningsReleasedAt)}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
