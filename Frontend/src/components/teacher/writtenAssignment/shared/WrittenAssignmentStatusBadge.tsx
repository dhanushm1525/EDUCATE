import type { WrittenAssignmentSubmissionStatus } from "../../../../types/writtenAssignment";

interface WrittenAssignmentStatusBadgeProps {
  status: WrittenAssignmentSubmissionStatus;
}

const statusConfig: Record<
  WrittenAssignmentSubmissionStatus,
  { label: string; className: string }
> = {
  SUBMITTED: {
    label: "Submitted",
    className: "border-blue-500/20 bg-blue-500/10 text-blue-400",
  },
  NEEDS_REVISION: {
    label: "Revision Required",
    className: "border-amber-500/20 bg-amber-500/10 text-amber-400",
  },
  APPROVED: {
    label: "Approved",
    className: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
  },
};

export function WrittenAssignmentStatusBadge({ status }: WrittenAssignmentStatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${config.className}`}
    >
      {config.label}
    </span>
  );
}
