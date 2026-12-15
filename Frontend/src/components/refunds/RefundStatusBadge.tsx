import type { RefundStatus } from "../../types/refund";

interface RefundStatusBadgeProps {
  status: RefundStatus;
}

interface RefundStatusPresentation {
  label: string;

  className: string;
}

// ============================================
// STATUS CONFIGURATION
// ============================================

const REFUND_STATUS_PRESENTATION: Record<RefundStatus, RefundStatusPresentation> = {
  requested: {
    label: "Requested",

    className: "border-blue-200 bg-blue-50 text-blue-700",
  },

  processing: {
    label: "Processing",

    className: "border-amber-200 bg-amber-50 text-amber-700",
  },

  processed: {
    label: "Processed",

    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },

  failed: {
    label: "Failed",

    className: "border-red-200 bg-red-50 text-red-700",
  },
};

// ============================================
// REFUND STATUS BADGE
// ============================================

export default function RefundStatusBadge({ status }: RefundStatusBadgeProps) {
  const presentation = REFUND_STATUS_PRESENTATION[status];

  return (
    <span
      className={`
        inline-flex w-fit items-center
        rounded-full border px-2.5 py-1
        text-xs font-semibold
        ${presentation.className}
      `}
    >
      {presentation.label}
    </span>
  );
}
