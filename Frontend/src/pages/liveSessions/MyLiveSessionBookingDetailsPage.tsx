import { useEffect, useRef, useState } from "react";

import { useNavigate, useParams } from "react-router-dom";

import { AlertCircle, ArrowLeft, Loader2, RefreshCw } from "lucide-react";

import { StudentNavbar } from "../../components/student/StudentNavbar";

import TeacherLayout from "../../components/teacher/layout/TeacherLayout";

import LiveSessionBookingCard from "../../components/liveSessions/LiveSessionBookingCard";

import LiveSessionReservationPanel from "../../components/liveSessions/LiveSessionReservationPanel";

import { useLiveSessionCheckout } from "../../hooks/useLiveSessionCheckout";

import { liveSessionService } from "../../services/liveSession.service";

import { useAuthStore } from "../../store/authStore";

import { useToastStore } from "../../store/toastStore";

import { getApiErrorMessage } from "../../utils/apiError";

import type { MyLiveSessionBooking, LiveSessionReservation } from "../../types/learnerLiveSession";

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
  const { bookingId } = useParams<{
    bookingId: string;
  }>();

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

  const [isReleasing, setIsReleasing] = useState(false);

  const [reservationError, setReservationError] = useState<string | null>(null);

  const isLoading = requestState.requestKey !== requestKey;

  const booking = isLoading ? null : requestState.booking;

  const errorMessage = isLoading ? null : requestState.errorMessage;

  const reservation = toExistingReservation(booking);

  const hasCheckoutOrder = Boolean(
    booking?.hasCheckoutIntent ||
    (reservation && checkout.orderAttemptId === reservation.reservationAttemptId),
  );

  const isMutating = isReleasing || checkout.isCheckingOut;

  const bookingsPath =
    role === "teacher" ? "/teacher/my-live-sessions" : "/student/my-live-sessions";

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
      addToast(
        "Please complete payment verification before leaving.",

        "info",
      );

      return;
    }

    navigate(bookingsPath);
  };

  // ============================================
  // REFRESH BOOKING
  // ============================================

  const handleRefresh = (): void => {
    if (mutationLockRef.current || checkout.hasPendingVerification) {
      return;
    }

    setReservationError(null);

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
      checkout.result
    ) {
      return;
    }

    mutationLockRef.current = true;

    setReservationError(null);

    try {
      await checkout.startCheckout(
        reservation,

        booking?.session?.title ?? "Live session booking",
      );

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
      checkout.result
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
      {/* Navigation */}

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

      {/* Heading */}

      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Booking Details</h1>

        <p className="mt-2 text-sm text-slate-500">
          View your booking and manage your reservation.
        </p>
      </div>

      {/* Loading state */}

      {isLoading && (
        <div role="status" className="flex min-h-40 items-center justify-center gap-3">
          <Loader2 size={28} className="animate-spin text-indigo-600" />

          <span className="text-sm text-slate-500">Loading booking details...</span>
        </div>
      )}

      {/* Request error */}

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

      {/* Booking and reservation information */}

      {(booking || checkout.result || checkout.hasPendingVerification) && (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0">
            {booking && <LiveSessionBookingCard booking={booking} />}

            {booking?.status === "reserved" &&
              !reservation &&
              !checkout.hasPendingVerification &&
              !checkout.result && (
                <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <AlertCircle size={20} className="mt-0.5 shrink-0 text-amber-600" />

                  <p className="text-sm leading-relaxed text-amber-800">
                    This reservation is no longer available for checkout. If payment was deducted,
                    please verify its status or contact support before paying again.
                  </p>
                </div>
              )}

            {checkout.error &&
              !reservation &&
              !checkout.hasPendingVerification &&
              !checkout.result && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
                >
                  {checkout.error}
                </div>
              )}
          </div>

          {(reservation || checkout.result || checkout.hasPendingVerification) && (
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
    </main>
  );
}
