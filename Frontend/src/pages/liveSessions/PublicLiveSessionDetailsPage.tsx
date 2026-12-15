import { useEffect, useRef, useState } from "react";

import { useNavigate, useParams } from "react-router-dom";

import { AlertCircle, ArrowLeft, Loader2, RefreshCw } from "lucide-react";

import { StudentNavbar } from "../../components/student/StudentNavbar";

import TeacherLayout from "../../components/teacher/layout/TeacherLayout";

import PublicLiveSessionDetails from "../../components/liveSessions/PublicLiveSessionDetails";

import LiveSessionReservationPanel from "../../components/liveSessions/LiveSessionReservationPanel";

import { useLiveSessionCheckout } from "../../hooks/useLiveSessionCheckout";

import { liveSessionService } from "../../services/liveSession.service";

import { useAuthStore } from "../../store/authStore";

import { useToastStore } from "../../store/toastStore";

import { getApiErrorMessage } from "../../utils/apiError";

import type { PublicLiveSession, LiveSessionReservation } from "../../types/learnerLiveSession";

interface PublicLiveSessionDetailsPageProps {
  role: "student" | "teacher";
}

interface PublicLiveSessionDetailsContentProps extends PublicLiveSessionDetailsPageProps {
  liveSessionId: string;
}

interface SessionRequestState {
  requestKey: string | null;

  session: PublicLiveSession | null;

  error: string | null;
}

// ============================================
// ROLE-SPECIFIC PAGE LAYOUT
// ============================================

export default function PublicLiveSessionDetailsPage({ role }: PublicLiveSessionDetailsPageProps) {
  const { liveSessionId } = useParams<{
    liveSessionId: string;
  }>();

  const userId = useAuthStore((state) => state.user?.id);

  const content = liveSessionId ? (
    <PublicLiveSessionDetailsContent
      key={`${userId ?? "unknown"}:${liveSessionId}`}
      liveSessionId={liveSessionId}
      role={role}
    />
  ) : (
    <div className="p-8 text-center text-red-600">Invalid live session identity.</div>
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
// LIVE SESSION DETAILS CONTENT
// ============================================

function PublicLiveSessionDetailsContent({
  role,
  liveSessionId,
}: PublicLiveSessionDetailsContentProps) {
  const navigate = useNavigate();

  const currentUserId = useAuthStore((state) => state.user?.id);

  const addToast = useToastStore((state) => state.addToast);

  // ============================================
  // SESSION STATE
  // ============================================

  const [refreshKey, setRefreshKey] = useState(0);

  const requestKey = `${liveSessionId}:${refreshKey}`;

  const [requestState, setRequestState] = useState<SessionRequestState>({
    requestKey: null,

    session: null,

    error: null,
  });

  const isLoading = requestState.requestKey !== requestKey;

  const session = isLoading ? null : requestState.session;

  const sessionError = isLoading ? null : requestState.error;

  // ============================================
  // RESERVATION STATE
  // ============================================

  const [reservation, setReservation] = useState<LiveSessionReservation | null>(null);

  const [isReserving, setIsReserving] = useState(false);

  const [isReleasing, setIsReleasing] = useState(false);

  const [reservationError, setReservationError] = useState<string | null>(null);

  const mutationLockRef = useRef(false);

  // ============================================
  // CHECKOUT STATE
  // ============================================

  const checkout = useLiveSessionCheckout();

  const isMutating = isReserving || isReleasing || checkout.isCheckingOut;

  const hasCheckoutOrder = Boolean(
    reservation && checkout.orderAttemptId === reservation.reservationAttemptId,
  );

  const isOwnSession = Boolean(
    currentUserId && session && currentUserId.toLowerCase() === session.teacherId.toLowerCase(),
  );

  // ============================================
  // LOAD LIVE SESSION DETAILS
  // ============================================

  useEffect(() => {
    let isActive = true;

    const loadSession = async (): Promise<void> => {
      try {
        const result = await liveSessionService.getPublishedById(liveSessionId);

        if (!isActive) {
          return;
        }

        setRequestState({
          requestKey,

          session: result,

          error: null,
        });
      } catch (error: unknown) {
        if (!isActive) {
          return;
        }

        setRequestState({
          requestKey,

          session: null,

          error: getApiErrorMessage(error),
        });
      }
    };

    void loadSession();

    return () => {
      isActive = false;
    };
  }, [liveSessionId, requestKey]);

  // ============================================
  // NAVIGATION
  // ============================================

  const handleBack = (): void => {
    if (mutationLockRef.current || isMutating) {
      return;
    }

    if (checkout.hasPendingVerification) {
      addToast(
        "Please complete payment verification before leaving this page.",

        "info",
      );

      return;
    }

    navigate(role === "teacher" ? "/teacher/explore-live-sessions" : "/student/live-sessions");
  };

  // ============================================
  // REFRESH SESSION DETAILS
  // ============================================

  const handleRefresh = (): void => {
    if (mutationLockRef.current || checkout.hasPendingVerification) {
      return;
    }

    setRefreshKey((previous) => previous + 1);
  };

  // ============================================
  // RESERVE A SEAT
  // ============================================

  const handleReserve = async (): Promise<void> => {
    if (
      !session ||
      !currentUserId ||
      isOwnSession ||
      mutationLockRef.current ||
      checkout.hasPendingVerification ||
      checkout.result ||
      hasCheckoutOrder
    ) {
      return;
    }

    mutationLockRef.current = true;

    setIsReserving(true);

    setReservationError(null);

    checkout.clearError();

    try {
      const result = await liveSessionService.reserve(session.liveSessionId);

      setReservation(result);

      addToast(
        result.alreadyReserved
          ? "Existing reservation retrieved successfully."
          : "Seat reserved successfully.",

        "success",
      );

      setRefreshKey((previous) => previous + 1);
    } catch (error: unknown) {
      const message = getApiErrorMessage(error);

      setReservationError(message);

      addToast(message, "error");
    } finally {
      mutationLockRef.current = false;

      setIsReserving(false);
    }
  };

  // ============================================
  // RELEASE RESERVATION
  // ============================================

  const handleRelease = async (): Promise<void> => {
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
        setReservationError("Reservation could not be released. Please try again.");

        return;
      }

      setReservation(null);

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
  // START PAYMENT CHECKOUT
  // ============================================

  const handleCheckout = async (): Promise<void> => {
    if (
      !reservation ||
      !currentUserId ||
      isOwnSession ||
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

        session?.title ?? "Live session booking",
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

    setReservationError(null);

    try {
      await checkout.retryVerification();

      setRefreshKey((previous) => previous + 1);
    } finally {
      mutationLockRef.current = false;
    }
  };

  // ============================================
  // PAGE CONTENT
  // ============================================

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Page navigation */}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          disabled={isMutating || checkout.hasPendingVerification}
          onClick={handleBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 transition hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ArrowLeft size={18} />
          Back to Live Sessions
        </button>

        <button
          type="button"
          disabled={isLoading || isMutating || checkout.hasPendingVerification}
          onClick={handleRefresh}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Loading state */}

      {isLoading && !reservation && !checkout.result && (
        <div className="flex min-h-80 flex-col items-center justify-center gap-3">
          <Loader2 size={32} className="animate-spin text-indigo-600" />

          <p className="text-sm text-slate-500">Loading live session details...</p>
        </div>
      )}

      {/* Error state */}

      {!isLoading && sessionError && (
        <div role="alert" className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-5">
          <div className="flex items-start gap-3">
            <AlertCircle size={22} className="mt-0.5 shrink-0 text-amber-600" />

            <div>
              <h2 className="font-semibold text-amber-900">Unable to load live session details</h2>

              <p className="mt-1 text-sm text-amber-800">{sessionError}</p>

              {reservation && (
                <p className="mt-2 text-sm text-amber-800">
                  Your current reservation or payment status is still displayed below.
                </p>
              )}

              {!checkout.hasPendingVerification && (
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={handleRefresh}
                  className="mt-3 text-sm font-semibold text-amber-900 underline disabled:opacity-50"
                >
                  Try Again
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Live session details and payment panel */}

      {(session || reservation || checkout.result) && (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* Session information */}

          <div className="min-w-0">
            {session ? (
              <PublicLiveSessionDetails session={session} />
            ) : isLoading ? (
              <div className="flex min-h-60 items-center justify-center rounded-xl border border-slate-200 bg-white">
                <Loader2 size={28} className="animate-spin text-indigo-600" />
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h2 className="font-semibold text-slate-900">Live Session Booking</h2>

                <p className="mt-2 text-sm text-slate-500">
                  Session details are currently unavailable. Check your booking or payment status.
                </p>
              </div>
            )}
          </div>

          {/* Reservation and checkout */}

          <aside className="lg:sticky lg:top-24">
            <LiveSessionReservationPanel
              session={session}
              reservation={reservation}
              isOwnSession={isOwnSession}
              isReserving={isReserving}
              isReleasing={isReleasing}
              isCheckingOut={checkout.isCheckingOut}
              hasCheckoutOrder={hasCheckoutOrder}
              hasPendingVerification={checkout.hasPendingVerification}
              paymentResult={checkout.result}
              error={reservationError}
              checkoutError={checkout.error}
              onReserve={handleReserve}
              onRelease={handleRelease}
              onCheckout={handleCheckout}
              onRetryVerification={handleRetryVerification}
            />
          </aside>
        </div>
      )}
    </main>
  );
}
