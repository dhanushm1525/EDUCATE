import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Video,
  XCircle,
  Receipt,
} from "lucide-react";

import { StudentNavbar } from "../../components/student/StudentNavbar";
import TeacherLayout from "../../components/teacher/layout/TeacherLayout";
import LiveSessionBookingCard from "../../components/liveSessions/LiveSessionBookingCard";
import LiveSessionReservationPanel from "../../components/liveSessions/LiveSessionReservationPanel";
import CancelLiveSessionBookingModal from "../../components/liveSessions/CancelLiveSessionBookingModal";
import { useLiveSessionCheckout } from "../../hooks/useLiveSessionCheckout";
import { liveSessionService } from "../../services/liveSession.service";
import { useAuthStore } from "../../store/authStore";
import { useToastStore } from "../../store/toastStore";
import { getApiErrorMessage } from "../../utils/apiError";
import type {
  MyLiveSessionBooking,
  LiveSessionReservation,
  CancelLiveSessionBookingResult,
} from "../../types/learnerLiveSession";

// ============================================
// COMPONENT PROPS
// ============================================

interface MyLiveSessionBookingDetailsPageProps {
  role: "student" | "teacher";
}

interface BookingDetailsContentProps extends MyLiveSessionBookingDetailsPageProps {
  bookingId: string;
}

interface BookingRequestState {
  requestKey: string | null;
  booking: MyLiveSessionBooking | null;
  errorMessage: string | null;
}

// ============================================
// CANCELLATION POLICY
// ============================================

const CANCELLATION_WINDOW_MS = 24 * 60 * 60 * 1000;

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function getCancellationDeadline(booking: MyLiveSessionBooking | null): number | null {
  if (!booking?.session) {
    return null;
  }

  const startTime = new Date(booking.session.scheduledStartAt).getTime();

  if (!Number.isFinite(startTime)) {
    return null;
  }

  return startTime - CANCELLATION_WINDOW_MS;
}

function canCancelPaidBooking(booking: MyLiveSessionBooking | null): boolean {
  if (!booking || booking.status !== "confirmed" || booking.session?.status !== "scheduled") {
    return false;
  }

  const deadline = getCancellationDeadline(booking);

  return deadline !== null && Date.now() <= deadline;
}

// ============================================
// EXISTING RESERVATION MAPPING
// ============================================

function toExistingReservation(
  booking: MyLiveSessionBooking | null,
): LiveSessionReservation | null {
  if (
    !booking ||
    booking.status !== "reserved" ||
    booking.isReservationExpired ||
    !booking.reservationExpiresAt ||
    booking.session?.status !== "scheduled"
  ) {
    return null;
  }

  return {
    bookingId: booking.bookingId,
    liveSessionId: booking.liveSessionId,
    reservationAttemptId: booking.reservationAttemptId,
    amount: booking.amount,
    currency: booking.currency,
    status: "reserved",
    reservationExpiresAt: booking.reservationExpiresAt,
    alreadyReserved: true,
  };
}

// ============================================
// ROLE-SPECIFIC PAGE LAYOUT
// ============================================

export default function MyLiveSessionBookingDetailsPage({
  role,
}: MyLiveSessionBookingDetailsPageProps) {
  const { bookingId } = useParams<{ bookingId: string }>();
  const userId = useAuthStore((state) => state.user?.id);

  const content =
    bookingId && userId ? (
      <BookingDetailsContent key={`${userId}:${bookingId}`} bookingId={bookingId} role={role} />
    ) : (
      <div className="p-8 text-center text-red-600">Invalid booking identity.</div>
    );

  if (role === "teacher") {
    return (
      <TeacherLayout mainClassName="min-h-screen min-w-0 bg-slate-50 text-slate-900">
        {content}
      </TeacherLayout>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <StudentNavbar />
      {content}
    </div>
  );
}

// ============================================
// BOOKING DETAILS CONTENT
// ============================================

function BookingDetailsContent({ role, bookingId }: BookingDetailsContentProps) {
  const navigate = useNavigate();
  const addToast = useToastStore((state) => state.addToast);
  const checkout = useLiveSessionCheckout();
  const mutationLockRef = useRef(false);

  // ============================================
  // REQUEST STATE
  // ============================================

  const [refreshKey, setRefreshKey] = useState(0);
  const requestKey = `${bookingId}:${refreshKey}`;

  const [requestState, setRequestState] = useState<BookingRequestState>({
    requestKey: null,
    booking: null,
    errorMessage: null,
  });

  // ============================================
  // RESERVATION STATE
  // ============================================

  const [isReleasing, setIsReleasing] = useState(false);
  const [reservationError, setReservationError] = useState<string | null>(null);

  // ============================================
  // CANCELLATION STATE
  // ============================================

  const [isCancellationModalOpen, setIsCancellationModalOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancellationError, setCancellationError] = useState<string | null>(null);
  const [cancellationResult, setCancellationResult] =
    useState<CancelLiveSessionBookingResult | null>(null);

  // ============================================
  // DERIVED BOOKING STATE
  // ============================================

  const isLoading = requestState.requestKey !== requestKey;
  const booking = isLoading ? null : requestState.booking;
  const errorMessage = isLoading ? null : requestState.errorMessage;
  const reservation = toExistingReservation(booking);

  const hasCheckoutOrder = Boolean(
    booking?.hasCheckoutIntent ||
    (reservation && checkout.orderAttemptId === reservation.reservationAttemptId),
  );

  const isMutating = isReleasing || isCancelling || checkout.isCheckingOut;
  const cancellationDeadline = getCancellationDeadline(booking);
  const isCancellationEligible = canCancelPaidBooking(booking);

  const isRefunded =
    booking?.status === "refunded" || cancellationResult?.bookingStatus === "refunded";
  const isRefundPending =
    !isRefunded &&
    (booking?.status === "refund_pending" ||
      cancellationResult?.bookingStatus === "refund_pending");
  const hasCancellationOutcome = isRefunded || isRefundPending;

  const showReservationPanel =
    !hasCancellationOutcome &&
    Boolean(reservation || checkout.result || checkout.hasPendingVerification);

  // ============================================
  // ROLE-SPECIFIC ROUTES
  // ============================================

  const bookingsPath =
    role === "teacher" ? "/teacher/my-live-sessions" : "/student/my-live-sessions";
  const refundsPath = role === "teacher" ? "/teacher/refunds" : "/student/refunds";

  // ============================================
  // LOAD EXISTING BOOKING
  // ============================================

  useEffect(() => {
    let isActive = true;

    const fetchBooking = async (): Promise<void> => {
      try {
        const result = await liveSessionService.getBookingById(bookingId);

        if (!isActive) {
          return;
        }

        setRequestState({
          requestKey,
          booking: result,
          errorMessage: null,
        });
      } catch (error: unknown) {
        if (!isActive) {
          return;
        }

        setRequestState({
          requestKey,
          booking: null,
          errorMessage: getApiErrorMessage(error),
        });
      }
    };

    void fetchBooking();

    return () => {
      isActive = false;
    };
  }, [bookingId, requestKey]);

  // ============================================
  // BACK NAVIGATION
  // ============================================

  const handleBack = (): void => {
    if (mutationLockRef.current || isMutating) {
      return;
    }

    if (checkout.hasPendingVerification) {
      addToast("Please complete payment verification before leaving.", "info");
      return;
    }

    navigate(bookingsPath);
  };

  // ============================================
  // VIEW REFUND HISTORY
  // ============================================

  const handleViewRefundHistory = (): void => {
    if (mutationLockRef.current || isMutating || checkout.hasPendingVerification) {
      return;
    }

    navigate(refundsPath);
  };

  // ============================================
  // JOIN LIVE CLASSROOM
  // ============================================

  const handleJoinClassroom = (): void => {
    if (
      !booking ||
      booking.status !== "confirmed" ||
      booking.session?.status !== "live" ||
      hasCancellationOutcome ||
      mutationLockRef.current ||
      isMutating ||
      checkout.hasPendingVerification
    ) {
      return;
    }

    navigate(`${bookingsPath}/classroom/${booking.liveSessionId}`);
  };

  // ============================================
  // REFRESH BOOKING
  // ============================================

  const handleRefresh = (): void => {
    if (mutationLockRef.current || checkout.hasPendingVerification) {
      return;
    }

    setReservationError(null);
    setCancellationError(null);
    setRefreshKey((previous) => previous + 1);
  };

  // ============================================
  // CONTINUE EXISTING CHECKOUT
  // ============================================

  const handleCheckout = async (): Promise<void> => {
    if (
      !reservation ||
      mutationLockRef.current ||
      checkout.hasPendingVerification ||
      checkout.result ||
      hasCancellationOutcome
    ) {
      return;
    }

    mutationLockRef.current = true;
    setReservationError(null);

    try {
      await checkout.startCheckout(reservation, booking?.session?.title ?? "Live session booking");
      setRefreshKey((previous) => previous + 1);
    } finally {
      mutationLockRef.current = false;
    }
  };

  // ============================================
  // RETRY PAYMENT VERIFICATION
  // ============================================

  const handleRetryVerification = async (): Promise<void> => {
    if (mutationLockRef.current || !checkout.hasPendingVerification || checkout.result) {
      return;
    }

    mutationLockRef.current = true;

    try {
      await checkout.retryVerification();
      setRefreshKey((previous) => previous + 1);
    } finally {
      mutationLockRef.current = false;
    }
  };

  // ============================================
  // RELEASE UNPAID RESERVATION
  // ============================================

  const handleReleaseReservation = async (): Promise<void> => {
    if (
      !reservation ||
      mutationLockRef.current ||
      hasCheckoutOrder ||
      checkout.hasPendingVerification ||
      checkout.result ||
      hasCancellationOutcome
    ) {
      return;
    }

    mutationLockRef.current = true;
    setIsReleasing(true);
    setReservationError(null);

    try {
      const result = await liveSessionService.cancelReservation(
        reservation.bookingId,
        reservation.reservationAttemptId,
      );

      if (result.booking.status !== "cancelled" && result.booking.status !== "expired") {
        setReservationError("Reservation could not be released.");
        return;
      }

      checkout.clearError();
      addToast(
        result.alreadyReleased
          ? "Reservation was already released."
          : "Reservation released successfully.",
        "success",
      );
      setRefreshKey((previous) => previous + 1);
    } catch (error: unknown) {
      const message = getApiErrorMessage(error);
      setReservationError(message);
      addToast(message, "error");
    } finally {
      mutationLockRef.current = false;
      setIsReleasing(false);
    }
  };

  // ============================================
  // OPEN CANCELLATION MODAL
  // ============================================

  const handleOpenCancellation = (): void => {
    if (
      mutationLockRef.current ||
      isMutating ||
      checkout.hasPendingVerification ||
      hasCancellationOutcome ||
      !canCancelPaidBooking(booking)
    ) {
      return;
    }

    setCancellationError(null);
    setIsCancellationModalOpen(true);
  };

  // ============================================
  // CLOSE CANCELLATION MODAL
  // ============================================

  const handleCloseCancellation = (): void => {
    if (mutationLockRef.current || isCancelling) {
      return;
    }

    setCancellationError(null);
    setIsCancellationModalOpen(false);
  };

  // ============================================
  // CANCEL CONFIRMED PAID BOOKING
  // ============================================

  const handleCancelBooking = async (reason: string): Promise<void> => {
    if (
      !booking ||
      mutationLockRef.current ||
      checkout.hasPendingVerification ||
      hasCancellationOutcome
    ) {
      return;
    }

    if (!canCancelPaidBooking(booking)) {
      setCancellationError(
        "The cancellation period has ended or this booking is no longer eligible for cancellation.",
      );
      return;
    }

    const normalizedReason = reason.trim();

    if (normalizedReason.length < 1 || normalizedReason.length > 500) {
      setCancellationError("Cancellation reason must contain between 1 and 500 characters.");
      return;
    }

    mutationLockRef.current = true;
    setIsCancelling(true);
    setCancellationError(null);

    try {
      const result = await liveSessionService.cancelBooking(booking.bookingId, {
        reservationAttemptId: booking.reservationAttemptId,
        reason: normalizedReason,
      });

      setCancellationResult(result);
      setIsCancellationModalOpen(false);
      checkout.clearError();

      if (result.bookingStatus === "refunded") {
        addToast("Booking cancelled and refund processed successfully.", "success");
      } else {
        addToast("Booking cancelled. Your refund is pending.", "info");
      }
    } catch (error: unknown) {
      const message = getApiErrorMessage(error);
      setCancellationError(message);
      setIsCancellationModalOpen(false);
      addToast(message, "error");
    } finally {
      // Reload even if refund processing fails after cancellation commits.
      setRefreshKey((previous) => previous + 1);
      mutationLockRef.current = false;
      setIsCancelling(false);
    }
  };

  // ============================================
  // NEW RESERVATIONS ARE NOT CREATED HERE
  // ============================================

  const handleReserveAgain = (): Promise<void> => {
    setReservationError("Explore live sessions to create a new reservation.");
    return Promise.resolve();
  };

  // ============================================
  // PAGE CONTENT
  // ============================================

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* NAVIGATION */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={handleBack}
          disabled={isMutating || checkout.hasPendingVerification}
          className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 transition hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ArrowLeft size={18} />
          Back to My Live Sessions
        </button>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isLoading || isMutating || checkout.hasPendingVerification}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* PAGE HEADING */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Booking Details</h1>
        <p className="mt-2 text-sm text-slate-500">
          View your booking, manage your reservation and check your refund status.
        </p>
      </div>

      {/* LOADING STATE */}
      {isLoading && (
        <div role="status" className="flex min-h-40 items-center justify-center gap-3">
          <Loader2 size={28} className="animate-spin text-indigo-600" />
          <span className="text-sm text-slate-500">Loading booking details...</span>
        </div>
      )}

      {/* REQUEST ERROR */}
      {!isLoading && errorMessage && (
        <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-5">
          <div className="flex items-start gap-3">
            <AlertCircle size={22} className="mt-0.5 shrink-0 text-red-600" />

            <div>
              <h2 className="font-semibold text-red-800">Unable to load booking</h2>
              <p className="mt-1 text-sm text-red-700">{errorMessage}</p>

              {!checkout.hasPendingVerification && (
                <button
                  type="button"
                  onClick={handleRefresh}
                  className="mt-3 text-sm font-semibold text-red-800 underline"
                >
                  Try Again
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CANCELLATION ERROR */}
      {cancellationError && !isCancellationModalOpen && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <p>{cancellationError}</p>
          <p className="mt-2">
            Check the latest booking status before attempting cancellation again.
          </p>
        </div>
      )}

      {/* REFUND RESULT */}
      {hasCancellationOutcome && (
        <section
          role="status"
          className={`mb-6 rounded-xl border p-5 ${
            isRefunded ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50"
          }`}
        >
          <div className="flex items-start gap-3">
            {isRefunded ? (
              <CheckCircle2 size={24} className="mt-0.5 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle size={24} className="mt-0.5 shrink-0 text-amber-600" />
            )}

            <div className="min-w-0 flex-1">
              <h2 className={`font-semibold ${isRefunded ? "text-emerald-800" : "text-amber-800"}`}>
                {isRefunded ? "Refund Processed" : "Refund Pending"}
              </h2>

              <p className="mt-1 text-sm text-slate-700">
                {isRefunded
                  ? "Your refund has been processed successfully. View your refund history to confirm the refund destination."
                  : "Your booking is no longer active. Your refund is awaiting completion."}
              </p>

              {!isRefunded && cancellationResult?.refundStatus === "failed" && (
                <p className="mt-2 text-sm font-medium text-red-700">
                  Refund processing failed and requires follow-up. Contact support if the issue
                  persists.
                </p>
              )}

              {/* REFUND REFERENCE */}
              {cancellationResult?.refundId && (
                <div className="mt-3">
                  <p className="text-xs font-medium text-slate-500">Refund reference</p>
                  <p className="mt-1 break-all text-sm text-slate-800">
                    {cancellationResult.refundId}
                  </p>
                </div>
              )}

              {/* VIEW REFUND HISTORY */}
              <button
                type="button"
                disabled={isMutating || checkout.hasPendingVerification}
                onClick={handleViewRefundHistory}
                className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Receipt size={16} />
                View Refund History
              </button>
            </div>
          </div>
        </section>
      )}

      {/* BOOKING AND RESERVATION INFORMATION */}
      {(booking || checkout.result || checkout.hasPendingVerification) && (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0">
            {booking && <LiveSessionBookingCard booking={booking} />}

            {/* LIVE CLASSROOM ACCESS */}
            {booking?.status === "confirmed" &&
              booking.session?.status === "live" &&
              !hasCancellationOutcome && (
                <section className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex min-w-0 items-start gap-3">
                      <Video size={24} className="mt-0.5 shrink-0 text-indigo-600" />

                      <div>
                        <h2 className="font-semibold text-indigo-900">Your Session Is Live</h2>
                        <p className="mt-1 text-sm text-indigo-700">
                          Join the classroom using your confirmed booking.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleJoinClassroom}
                      disabled={isMutating || checkout.hasPendingVerification}
                      className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Video size={17} />
                      Join Classroom
                    </button>
                  </div>
                </section>
              )}

            {/* UNAVAILABLE RESERVATION */}
            {booking?.status === "reserved" &&
              !reservation &&
              !checkout.hasPendingVerification &&
              !checkout.result &&
              !hasCancellationOutcome && (
                <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <AlertCircle size={20} className="mt-0.5 shrink-0 text-amber-600" />
                  <p className="text-sm leading-relaxed text-amber-800">
                    This reservation is no longer available for checkout. If payment was deducted,
                    please verify its status or contact support before paying again.
                  </p>
                </div>
              )}

            {/* CHECKOUT ERROR */}
            {checkout.error &&
              !reservation &&
              !checkout.hasPendingVerification &&
              !checkout.result &&
              !hasCancellationOutcome && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
                >
                  {checkout.error}
                </div>
              )}

            {/* CONFIRMED BOOKING CANCELLATION */}
            {booking?.status === "confirmed" && !hasCancellationOutcome && (
              <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50">
                    <XCircle size={22} className="text-red-600" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h2 className="font-bold text-slate-900">Cancel Booking</h2>
                    <p className="mt-1 text-sm leading-relaxed text-slate-500">
                      Confirmed bookings can be cancelled for a full refund to your EDUCATE wallet
                      at least 24 hours before the scheduled session starts.
                    </p>
                  </div>
                </div>

                {/* CANCELLATION DEADLINE */}
                {cancellationDeadline !== null && booking.session?.status === "scheduled" && (
                  <div className="mt-4 rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Cancellation deadline</p>
                    <p className="mt-1 text-sm font-semibold text-slate-700">
                      {dateFormatter.format(new Date(cancellationDeadline))}
                    </p>
                  </div>
                )}

                {/* CANCELLATION ACTION */}
                {isCancellationEligible ? (
                  <button
                    type="button"
                    onClick={handleOpenCancellation}
                    disabled={isMutating || checkout.hasPendingVerification}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <XCircle size={17} />
                    Cancel Booking
                  </button>
                ) : (
                  <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="text-sm text-slate-600">
                      Cancellation is no longer available for this booking.
                    </p>
                  </div>
                )}
              </section>
            )}
          </div>

          {/* RESERVATION AND PAYMENT PANEL */}
          {showReservationPanel && (
            <aside className="lg:sticky lg:top-24">
              <LiveSessionReservationPanel
                session={null}
                reservation={reservation}
                isOwnSession={false}
                isReserving={false}
                isReleasing={isReleasing}
                isCheckingOut={checkout.isCheckingOut}
                hasCheckoutOrder={hasCheckoutOrder}
                hasPendingVerification={checkout.hasPendingVerification}
                paymentResult={checkout.result}
                error={reservationError}
                checkoutError={checkout.error}
                onReserve={handleReserveAgain}
                onRelease={handleReleaseReservation}
                onCheckout={handleCheckout}
                onRetryVerification={handleRetryVerification}
              />
            </aside>
          )}
        </div>
      )}

      {/* BOOKING CANCELLATION MODAL */}
      {isCancellationModalOpen && booking && (
        <CancelLiveSessionBookingModal
          sessionTitle={booking.session?.title ?? "Live Session"}
          amount={booking.amount}
          isCancelling={isCancelling}
          error={cancellationError}
          onClose={handleCloseCancellation}
          onConfirm={handleCancelBooking}
        />
      )}
    </main>
  );
}
