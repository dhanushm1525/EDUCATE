import { AlertCircle, CalendarDays, Clock, Globe, Receipt, UserRound, Video } from "lucide-react";

import LiveSessionBookingStatusBadge from "./LiveSessionBookingStatusBadge";

import type { MyLiveSessionBooking } from "../../types/learnerLiveSession";

import type { LiveSessionStatus } from "../../types/liveSession";

interface LiveSessionBookingCardProps {
  booking: MyLiveSessionBooking;
}

// ============================================
// FORMATTERS
// ============================================

const priceFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",

  currency: "INR",

  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",

  month: "short",

  year: "numeric",

  hour: "numeric",

  minute: "2-digit",
});

const SESSION_STATUS_LABELS: Record<LiveSessionStatus, string> = {
  draft: "Draft",

  scheduled: "Scheduled",

  live: "Live Now",

  completed: "Completed",

  cancelled: "Session Cancelled",
};

const SESSION_STATUS_STYLES: Record<LiveSessionStatus, string> = {
  draft: "bg-slate-100 text-slate-600",

  scheduled: "bg-indigo-50 text-indigo-700",

  live: "bg-red-50 text-red-700",

  completed: "bg-emerald-50 text-emerald-700",

  cancelled: "bg-red-50 text-red-700",
};

function formatDate(value: string): string {
  const date = new Date(value);

  return Number.isFinite(date.getTime()) ? dateFormatter.format(date) : "Unavailable";
}

// ============================================
// BOOKING CARD
// ============================================

export default function LiveSessionBookingCard({ booking }: LiveSessionBookingCardProps) {
  const session = booking.session;

  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      {/* Session heading */}

      <div className="flex flex-wrap items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50">
          <Video size={24} className="text-indigo-600" />
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="break-words text-lg font-bold text-slate-900">
            {session?.title ?? "Live Session"}
          </h2>

          <div className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
            <UserRound size={14} className="shrink-0" />

            <span>{session?.teacherName ?? "Instructor unavailable"}</span>
          </div>
        </div>

        <LiveSessionBookingStatusBadge status={booking.status} />
      </div>

      {/* Session details */}

      {session ? (
        <div className="mt-5 space-y-3 text-sm text-slate-600">
          <div className="flex items-center gap-3">
            <CalendarDays size={17} className="shrink-0 text-indigo-500" />

            <span>{formatDate(session.scheduledStartAt)}</span>
          </div>

          <div className="flex items-center gap-3">
            <Clock size={17} className="shrink-0 text-indigo-500" />

            <span>{session.durationMinutes} minutes</span>
          </div>

          <div className="flex items-center gap-3">
            <Globe size={17} className="shrink-0 text-indigo-500" />

            <span>{session.language}</span>
          </div>
        </div>
      ) : (
        <div className="mt-5 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />

          <span>Session details are unavailable. Your booking record is still available.</span>
        </div>
      )}

      {/* Reservation information */}

      {booking.status === "reserved" && (
        <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-3">
          <p className="text-xs font-semibold text-blue-700">Reservation Information</p>

          <p className="mt-1 text-sm text-blue-800">
            {booking.isReservationExpired
              ? "The reservation time has elapsed."
              : booking.reservationExpiresAt
                ? `Expires at ${formatDate(booking.reservationExpiresAt)}`
                : "Reservation expiry unavailable"}
          </p>

          {booking.hasCheckoutIntent && (
            <p className="mt-2 text-xs text-blue-700">
              This reservation has an associated checkout. Check your payment status before paying
              again.
            </p>
          )}
        </div>
      )}

      {/* Cancellation reason */}

      {booking.cancellationReason && (
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs font-semibold text-slate-600">Cancellation reason</p>

          <p className="mt-1 break-words text-sm text-slate-700">{booking.cancellationReason}</p>
        </div>
      )}

      {/* Refund information */}

      {booking.status === "refunded" && booking.refundedAt && (
        <div className="mt-4 rounded-lg bg-purple-50 p-3">
          <p className="text-xs font-semibold text-purple-700">Refund processed</p>

          <p className="mt-1 text-sm text-purple-700">{formatDate(booking.refundedAt)}</p>
        </div>
      )}

      {/* Booking reference */}

      <div className="mt-5 flex items-start gap-2">
        <Receipt size={15} className="mt-0.5 shrink-0 text-slate-400" />

        <div className="min-w-0">
          <p className="text-xs text-slate-500">Booking reference</p>

          <p className="mt-1 break-all text-xs font-medium text-slate-700">{booking.bookingId}</p>
        </div>
      </div>

      {/* Booking amount and session status */}

      <div className="mt-auto pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div>
            <p className="text-xs text-slate-500">Booking amount</p>

            <p className="mt-0.5 text-xl font-bold text-slate-900">
              {priceFormatter.format(booking.amount / 100)}
            </p>
          </div>

          {session && (
            <span
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${SESSION_STATUS_STYLES[session.status]}`}
            >
              {SESSION_STATUS_LABELS[session.status]}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
