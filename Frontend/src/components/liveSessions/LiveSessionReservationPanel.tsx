import { useEffect, useState } from "react";

import { AlertCircle, CheckCircle2, Clock, CreditCard, Lock, Ticket, Users } from "lucide-react";

import { Button } from "../common/ui/Button";

import LiveSessionPaymentResult from "./LiveSessionPaymentResult";

import type {
  PublicLiveSession,
  LiveSessionReservation,
  VerifyLiveSessionPaymentResult,
} from "../../types/learnerLiveSession";

interface LiveSessionReservationPanelProps {
  session: PublicLiveSession | null;

  reservation: LiveSessionReservation | null;

  isOwnSession: boolean;

  isReserving: boolean;

  isReleasing: boolean;

  isCheckingOut: boolean;

  hasCheckoutOrder: boolean;

  hasPendingVerification: boolean;

  paymentResult: VerifyLiveSessionPaymentResult | null;

  error: string | null;

  checkoutError: string | null;

  onReserve: () => Promise<void>;

  onRelease: () => Promise<void>;

  onCheckout: () => Promise<void>;

  onRetryVerification: () => Promise<void>;
}

interface ActiveReservationProps {
  reservation: LiveSessionReservation;

  isReserving: boolean;

  isReleasing: boolean;

  isCheckingOut: boolean;

  hasCheckoutOrder: boolean;

  canRenew: boolean;

  onReserve: () => Promise<void>;

  onRelease: () => Promise<void>;

  onCheckout: () => Promise<void>;
}

const priceFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

// ============================================
// COUNTDOWN HELPERS
// ============================================

function calculateRemainingSeconds(expiresAt: string, now: number): number {
  const expiry = new Date(expiresAt).getTime();

  if (!Number.isFinite(expiry)) {
    return 0;
  }

  return Math.max(
    0,

    Math.ceil((expiry - now) / 1000),
  );
}

function formatRemainingTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);

  const remainingSeconds = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

// ============================================
// ACTIVE RESERVATION
// ============================================

function ActiveReservation({
  reservation,
  isReserving,
  isReleasing,
  isCheckingOut,
  hasCheckoutOrder,
  canRenew,
  onReserve,
  onRelease,
  onCheckout,
}: ActiveReservationProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, []);

  const remainingSeconds = calculateRemainingSeconds(
    reservation.reservationExpiresAt,

    now,
  );

  const isExpired = remainingSeconds === 0;

  const isBusy = isReserving || isReleasing || isCheckingOut;

  return (
    <div className="space-y-5">
      {/* Reservation status */}

      <div className="flex items-center gap-3">
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-full ${
            isExpired ? "bg-amber-100 text-amber-600" : "bg-emerald-100 text-emerald-600"
          }`}
        >
          {isExpired ? <Clock size={24} /> : <CheckCircle2 size={24} />}
        </div>

        <div>
          <h2 className="font-bold text-slate-900">
            {isExpired ? "Reservation Expired" : "Seat Reserved"}
          </h2>

          <p className="text-xs text-slate-500">
            {isExpired ? "Your reservation time has elapsed" : "Complete your payment to confirm"}
          </p>
        </div>
      </div>

      {/* Countdown */}

      <div
        className={`rounded-xl border p-4 text-center ${
          isExpired ? "border-red-200 bg-red-50" : "border-indigo-200 bg-indigo-50"
        }`}
      >
        <p className="text-xs font-medium text-slate-600">Reservation time remaining</p>

        <p
          className={`mt-2 text-3xl font-bold tabular-nums ${
            isExpired ? "text-red-600" : "text-indigo-700"
          }`}
        >
          {formatRemainingTime(remainingSeconds)}
        </p>
      </div>

      {/* Pricing */}

      <div className="flex items-center justify-between border-y border-slate-100 py-4">
        <span className="text-sm text-slate-500">Total payable</span>

        <span className="text-2xl font-bold text-slate-900">
          {priceFormatter.format(reservation.amount / 100)}
        </span>
      </div>

      {/* Checkout */}

      {!isExpired && (
        <Button
          type="button"
          size="lg"
          className="w-full"
          loading={isCheckingOut}
          disabled={isBusy}
          onClick={() => void onCheckout()}
        >
          <CreditCard size={17} />

          {isCheckingOut
            ? "Processing Payment..."
            : hasCheckoutOrder
              ? "Resume Payment"
              : "Proceed to Payment"}
        </Button>
      )}

      {/* Expired reservation */}

      {isExpired && canRenew && !hasCheckoutOrder && (
        <Button
          type="button"
          className="w-full"
          loading={isReserving}
          disabled={isBusy}
          onClick={() => void onReserve()}
        >
          <Ticket size={17} />
          Reserve Again
        </Button>
      )}

      {/* Cancellation */}

      {!hasCheckoutOrder && (
        <Button
          type="button"
          variant="danger"
          className="w-full"
          loading={isReleasing}
          disabled={isBusy}
          onClick={() => void onRelease()}
        >
          Release Reservation
        </Button>
      )}

      {/* Existing checkout restriction */}

      {hasCheckoutOrder && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
          {isExpired
            ? "This reservation has an existing payment order. If money was deducted, do not make another payment. Contact support to resolve the checkout."
            : "A checkout order already exists. Resume the existing checkout instead of creating another reservation."}
        </div>
      )}

      {/* Payment information */}

      {!isExpired && (
        <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
          <Lock size={14} />
          Payment handled by Razorpay
        </div>
      )}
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
  isCheckingOut,
  hasCheckoutOrder,
  hasPendingVerification,
  paymentResult,
  error,
  checkoutError,
  onReserve,
  onRelease,
  onCheckout,
  onRetryVerification,
}: LiveSessionReservationPanelProps) {
  // ============================================
  // TERMINAL PAYMENT RESULT
  // ============================================

  if (paymentResult) {
    return <LiveSessionPaymentResult result={paymentResult} />;
  }

  const isBusy = isReserving || isReleasing || isCheckingOut;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      {/* Reservation errors */}

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" />

          <span>{error}</span>
        </div>
      )}

      {/* Checkout errors */}

      {checkoutError && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" />

          <span>{checkoutError}</span>
        </div>
      )}

      {/* Existing payment awaiting verification */}

      {hasPendingVerification ? (
        <div className="space-y-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100">
            <Clock size={25} className="text-amber-600" />
          </div>

          <h2 className="text-lg font-bold text-slate-900">Payment Verification Pending</h2>

          <p className="text-sm leading-relaxed text-slate-600">
            Payment details have been received. Your booking will be confirmed only after
            verification succeeds.
          </p>

          <p className="text-sm font-medium text-amber-700">
            Do not make another payment or leave this page while verification is pending.
          </p>

          <Button
            type="button"
            className="w-full"
            loading={isCheckingOut}
            disabled={isBusy}
            onClick={() => void onRetryVerification()}
          >
            {isCheckingOut ? "Verifying Payment..." : "Retry Verification"}
          </Button>
        </div>
      ) : reservation ? (
        <ActiveReservation
          key={reservation.reservationAttemptId}
          reservation={reservation}
          isReserving={isReserving}
          isReleasing={isReleasing}
          isCheckingOut={isCheckingOut}
          hasCheckoutOrder={hasCheckoutOrder}
          canRenew={Boolean(session && !isOwnSession)}
          onReserve={onReserve}
          onRelease={onRelease}
          onCheckout={onCheckout}
        />
      ) : session ? (
        <div className="space-y-5">
          {/* Session price */}

          <div>
            <p className="text-sm text-slate-500">Session price</p>

            <p className="mt-1 text-3xl font-bold text-slate-900">
              {priceFormatter.format(session.price / 100)}
            </p>
          </div>

          {/* Seat availability */}

          <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-3 text-sm">
            <Users size={18} className="text-indigo-600" />

            <span
              className={
                session.isSoldOut ? "font-medium text-red-600" : "font-medium text-emerald-600"
              }
            >
              {session.isSoldOut
                ? "Currently sold out"
                : `${session.availableSeats} seats available`}
            </span>
          </div>

          {/* Own-session restriction */}

          {isOwnSession ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              You cannot book your own live session.
            </div>
          ) : (
            <>
              <Button
                type="button"
                size="lg"
                className="w-full"
                loading={isReserving}
                disabled={isBusy}
                onClick={() => void onReserve()}
              >
                <Ticket size={17} />

                {isReserving
                  ? "Reserving Seat..."
                  : session.isSoldOut
                    ? "Check / Resume Reservation"
                    : "Reserve Seat"}
              </Button>

              <div className="flex items-start gap-2 text-xs leading-relaxed text-slate-500">
                <Clock size={15} className="mt-0.5 shrink-0" />

                <span>
                  Your seat is reserved for up to 15 minutes or until the session begins, whichever
                  comes first.
                </span>
              </div>
            </>
          )}
        </div>
      ) : (
        <p className="text-sm text-slate-500">Reservation information is unavailable.</p>
      )}
    </section>
  );
}
