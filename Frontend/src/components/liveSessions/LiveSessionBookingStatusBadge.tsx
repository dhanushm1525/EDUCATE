import type { LiveSessionBookingStatus } from "../../types/learnerLiveSession";

interface LiveSessionBookingStatusBadgeProps {
  status: LiveSessionBookingStatus;
}

interface BookingStatusPresentation {
  label: string;

  className: string;
}

// ============================================
// STATUS CONFIGURATION
// ============================================

const BOOKING_STATUS_PRESENTATION: Record<LiveSessionBookingStatus, BookingStatusPresentation> = {
  reserved: {
    label: "Reserved",

    className: "border-blue-200 bg-blue-50 text-blue-700",
  },

  confirmed: {
    label: "Confirmed",

    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },

  expired: {
    label: "Expired",

    className: "border-slate-200 bg-slate-100 text-slate-600",
  },

  cancelled: {
    label: "Cancelled",

    className: "border-red-200 bg-red-50 text-red-700",
  },

  refund_pending: {
    label: "Refund Pending",

    className: "border-amber-200 bg-amber-50 text-amber-700",
  },

  refunded: {
    label: "Refunded",

    className: "border-purple-200 bg-purple-50 text-purple-700",
  },
};

// ============================================
// BOOKING STATUS BADGE
// ============================================

export default function LiveSessionBookingStatusBadge({
  status,
}: LiveSessionBookingStatusBadgeProps) {
  const presentation = BOOKING_STATUS_PRESENTATION[status];

  return (
    <span
      className={`inline-flex w-fit items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${presentation.className}`}
    >
      {presentation.label}
    </span>
  );
}
