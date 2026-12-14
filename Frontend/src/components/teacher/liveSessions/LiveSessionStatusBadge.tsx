import type { LiveSessionStatus } from "../../../types/liveSession";

interface LiveSessionStatusBadgeProps {
  status: LiveSessionStatus;
}

const statusConfig: Record<
  LiveSessionStatus,
  {
    label: string;
    className: string;
  }
> = {
  draft: {
    label: "Draft",
    className: "border-slate-700 bg-slate-800 text-slate-300",
  },

  scheduled: {
    label: "Scheduled",
    className: "border-blue-500/20 bg-blue-500/10 text-blue-400",
  },

  live: {
    label: "Live",
    className: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
  },

  completed: {
    label: "Completed",
    className: "border-indigo-500/20 bg-indigo-500/10 text-indigo-400",
  },

  cancelled: {
    label: "Cancelled",
    className: "border-red-500/20 bg-red-500/10 text-red-400",
  },
};

export default function LiveSessionStatusBadge({ status }: LiveSessionStatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <span
      className={`
        inline-flex items-center gap-1.5
        rounded-full border px-2.5 py-1
        text-xs font-medium
        ${config.className}
      `}
    >
      {status === "live" && (
        <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
      )}

      {config.label}
    </span>
  );
}
