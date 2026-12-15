import { useEffect, useState } from "react";

import { AlertCircle, CheckCircle2, Clock, Lock, Ticket, Users } from "lucide-react";

import { Button } from "../common/ui/Button";

import type { PublicLiveSession, LiveSessionReservation } from "../../types/learnerLiveSession";

// ============================================
// COMPONENT PROPS
// ============================================

interface LiveSessionReservationPanelProps {
  session: PublicLiveSession | null;

  reservation: LiveSessionReservation | null;

  isOwnSession: boolean;

  isReserving: boolean;

  isReleasing: boolean;

  error: string | null;

  onReserve: () => Promise<void>;

  onRelease: () => Promise<void>;
}

// ============================================
// PRICE FORMATTER
// ============================================

const priceFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",

  currency: "INR",
});

// ============================================
// RESERVATION REMAINING TIME
// ============================================

function calculateRemainingSeconds(expiresAt: string, now: number): number {
  const expiration = new Date(expiresAt).getTime();

  if (!Number.isFinite(expiration)) {
    return 0;
  }

  return Math.max(0, Math.ceil((expiration - now) / 1000));
}

function formatRemainingTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);

  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

// ============================================
// ACTIVE RESERVATION PROPS
// ============================================

interface ActiveReservationProps {
  reservation: LiveSessionReservation;

  isReserving: boolean;

  isReleasing: boolean;

  canRenew: boolean;

  onReserve: () => Promise<void>;

  onRelease: () => Promise<void>;
}

// ============================================
// ACTIVE RESERVATION
// ============================================

function ActiveReservation({
  reservation,
  isReserving,
  isReleasing,
  canRenew,
  onReserve,
  onRelease,
}: ActiveReservationProps) {
  const [now, setNow] = useState(() => Date.now());

  const remainingSeconds = calculateRemainingSeconds(reservation.reservationExpiresAt, now);

  const isExpired = remainingSeconds === 0;

  const isBusy = isReserving || isReleasing;

  // ============================================
  // COUNTDOWN
  // ============================================

  useEffect(() => {
    const interval = window.setInterval(
      () => {
        setNow(Date.now());
      },

      1000,
    );

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  return (
    <div className="space-y-5">
      {/* RESERVATION STATUS */}

      <div className="flex items-start gap-3">
        {isExpired ? (
          <AlertCircle size={24} className="shrink-0 text-amber-500" />
        ) : (
          <CheckCircle2 size={24} className="shrink-0 text-emerald-500" />
        )}

        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {isExpired ? "Reservation Time Elapsed" : "Seat Reserved"}
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            {isExpired
              ? "The displayed reservation period has ended. The server determines whether another reservation is available."
              : "Your seat is temporarily reserved. Complete payment before the reservation expires."}
          </p>
        </div>
      </div>

      {/* COUNTDOWN DISPLAY */}

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-center">
        <div className="flex items-center justify-center gap-2 text-sm text-amber-700">
          <Clock size={17} />

          <span>Time Remaining</span>
        </div>

        <p className="mt-3 text-4xl font-bold tabular-nums text-amber-700">
          {formatRemainingTime(remainingSeconds)}
        </p>
      </div>

      {/* RESERVED PRICE */}

      <div className="flex items-center justify-between border-t border-slate-200 pt-4">
        <span className="text-sm text-slate-500">Reservation Price</span>

        <span className="text-xl font-bold text-slate-900">
          {priceFormatter.format(reservation.amount / 100)}
        </span>
      </div>

      {/* RESERVATION ACTIONS */}

      {isExpired && canRenew && (
        <Button
          type="button"
          className="w-full"
          loading={isReserving}
          disabled={isBusy}
          onClick={() => {
            void onReserve();
          }}
        >
          Reserve Again
        </Button>
      )}

      {!isExpired && (
        <div className="rounded-lg bg-slate-100 p-3 text-center text-sm text-slate-500">
          Payment checkout will be enabled in the next integration step.
        </div>
      )}

      <Button
        type="button"
        variant="danger"
        className="w-full"
        loading={isReleasing}
        disabled={isBusy}
        onClick={() => {
          void onRelease();
        }}
      >
        Release Reservation
      </Button>

      <p className="text-center text-xs text-slate-500">
        Remaining time is based on the reservation expiry returned by the server.
      </p>
    </div>
  );
}

// ============================================
// RESERVATION PANEL
// ============================================

export default function LiveSessionReservationPanel({
  session,
  reservation,
  isOwnSession,
  isReserving,
  isReleasing,
  error,
  onReserve,
  onRelease,
}: LiveSessionReservationPanelProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      {reservation ? (
        <ActiveReservation
          key={reservation.reservationAttemptId}
          reservation={reservation}
          canRenew={Boolean(session) && !isOwnSession}
          isReserving={isReserving}
          isReleasing={isReleasing}
          onReserve={onReserve}
          onRelease={onRelease}
        />
      ) : (
        session && (
          <div className="space-y-5">
            {/* PRICE */}

            <div>
              <p className="text-sm text-slate-500">Session Price</p>

              <p className="mt-2 text-3xl font-bold text-slate-900">
                {priceFormatter.format(session.price / 100)}
              </p>
            </div>

            {/* SEAT AVAILABILITY */}

            <div
              className={`
                flex items-center gap-2
                rounded-lg p-3 text-sm

                ${session.isSoldOut ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-700"}
              `}
            >
              <Users size={19} />

              <span>
                {session.isSoldOut ? "Sold Out" : `${session.availableSeats} seats available`}
              </span>
            </div>

            {/* OWN SESSION RESTRICTION */}

            {isOwnSession ? (
              <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-4 text-sm text-amber-700">
                <Lock size={18} className="shrink-0" />

                <p>Teachers cannot reserve their own live sessions.</p>
              </div>
            ) : (
              <>
                <Button
                  type="button"
                  size="lg"
                  className="w-full"
                  loading={isReserving}
                  disabled={isReserving || isReleasing}
                  onClick={() => {
                    void onReserve();
                  }}
                >
                  {!isReserving && <Ticket size={18} />}

                  {session.isSoldOut ? "Check / Resume Reservation" : "Reserve Seat"}
                </Button>

                {session.isSoldOut ? (
                  <p className="text-xs leading-relaxed text-slate-500">
                    You can resume an existing reservation or reserve a seat if availability has
                    changed.
                  </p>
                ) : (
                  <p className="text-xs leading-relaxed text-slate-500">
                    Your seat will be temporarily reserved for up to 15 minutes, or until the
                    session starts, whichever comes first.
                  </p>
                )}
              </>
            )}

            {/* RESERVATION INFORMATION */}

            <div className="flex items-start gap-2 border-t border-slate-200 pt-4">
              <Lock size={17} className="mt-0.5 shrink-0 text-slate-400" />

              <p className="text-xs leading-relaxed text-slate-500">
                Your booking will be confirmed only after successful payment verification.
              </p>
            </div>
          </div>
        )
      )}

      {/* API ERROR */}

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
        >
          {error}
        </div>
      )}
    </section>
  );
}
