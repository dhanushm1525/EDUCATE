import { useEffect, useRef, useState } from "react";

import { useNavigate, useParams } from "react-router-dom";

import { ArrowLeft, AlertCircle, LoaderCircle, RefreshCw } from "lucide-react";

import TeacherLayout from "../../components/teacher/layout/TeacherLayout";

import { StudentNavbar } from "../../components/student/StudentNavbar";

import PublicLiveSessionDetails from "../../components/liveSessions/PublicLiveSessionDetails";

import LiveSessionReservationPanel from "../../components/liveSessions/LiveSessionReservationPanel";

import { liveSessionService } from "../../services/liveSession.service";

import { useAuthStore } from "../../store/authStore";

import { useToastStore } from "../../store/toastStore";

import { getApiErrorMessage } from "../../utils/apiError";

import type { PublicLiveSession, LiveSessionReservation } from "../../types/learnerLiveSession";

// ============================================
// PAGE PROPS
// ============================================

interface PublicLiveSessionDetailsPageProps {
  role: "student" | "teacher";
}

// ============================================
// LOAD STATE
// ============================================

interface PublicSessionLoadState {
  requestKey: string;

  session: PublicLiveSession | null;

  error: string | null;
}

// ============================================
// ROLE-BASED PAGE LAYOUT
// ============================================

export default function PublicLiveSessionDetailsPage({ role }: PublicLiveSessionDetailsPageProps) {
  const { liveSessionId } = useParams<{
    liveSessionId: string;
  }>();

  const content = (
    <PublicLiveSessionDetailsContent
      key={liveSessionId}
      role={role}
      liveSessionId={liveSessionId}
    />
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
// PAGE CONTENT PROPS
// ============================================

interface PublicLiveSessionDetailsContentProps {
  role: "student" | "teacher";

  liveSessionId?: string;
}

// ============================================
// SHARED PAGE CONTENT
// ============================================

function PublicLiveSessionDetailsContent({
  role,
  liveSessionId,
}: PublicLiveSessionDetailsContentProps) {
  const navigate = useNavigate();

  const currentUserId = useAuthStore((state) => state.user?.id);

  const addToast = useToastStore((state) => state.addToast);

  const [refreshKey, setRefreshKey] = useState(0);

  const [loadState, setLoadState] = useState<PublicSessionLoadState | null>(null);

  // ============================================
  // RESERVATION STATE
  // ============================================

  const [reservation, setReservation] = useState<LiveSessionReservation | null>(null);

  const [isReserving, setIsReserving] = useState(false);

  const [isReleasing, setIsReleasing] = useState(false);

  const [reservationError, setReservationError] = useState<string | null>(null);

  const mutationLock = useRef(false);

  const isMutating = isReserving || isReleasing;

  const hasValidSessionId =
    typeof liveSessionId === "string" && /^[a-fA-F0-9]{24}$/.test(liveSessionId);

  const requestKey = `${liveSessionId ?? ""}:${refreshKey}`;

  // ============================================
  // LOAD PUBLISHED SESSION
  // ============================================

  useEffect(() => {
    if (!liveSessionId || !hasValidSessionId) {
      return;
    }

    let cancelled = false;

    const loadSession = async (): Promise<void> => {
      try {
        const session = await liveSessionService.getPublishedById(liveSessionId);

        if (cancelled) {
          return;
        }

        setLoadState({
          requestKey,

          session,

          error: null,
        });
      } catch (error: unknown) {
        if (cancelled) {
          return;
        }

        setLoadState({
          requestKey,

          session: null,

          error: getApiErrorMessage(error),
        });
      }
    };

    void loadSession();

    return () => {
      cancelled = true;
    };
  }, [liveSessionId, hasValidSessionId, requestKey]);

  // ============================================
  // DERIVED STATE
  // ============================================

  const currentState = loadState?.requestKey === requestKey ? loadState : null;

  const session = currentState?.session ?? null;

  const loadError = currentState?.error ?? null;

  const isLoading = hasValidSessionId && currentState === null;

  const isOwnSession = Boolean(
    currentUserId && session && currentUserId.toLowerCase() === session.teacherId.toLowerCase(),
  );

  // ============================================
  // NAVIGATION
  // ============================================

  const handleBack = (): void => {
    if (mutationLock.current) {
      return;
    }

    navigate(role === "teacher" ? "/teacher/explore-live-sessions" : "/student/live-sessions");
  };

  // ============================================
  // REFRESH SESSION
  // ============================================

  const handleRefresh = (): void => {
    if (mutationLock.current) {
      return;
    }

    setRefreshKey((previous) => previous + 1);
  };

  // ============================================
  // RESERVE SESSION SEAT
  // ============================================

  const handleReserve = async (): Promise<void> => {
    if (!session || !currentUserId || isOwnSession || mutationLock.current) {
      return;
    }

    mutationLock.current = true;

    setIsReserving(true);

    setReservationError(null);

    try {
      const result = await liveSessionService.reserve(session.liveSessionId);

      setReservation(result);

      addToast(
        result.alreadyReserved ? "Existing reservation retrieved" : "Seat reserved successfully",

        "success",
      );

      // Retrieve updated session availability.

      setRefreshKey((previous) => previous + 1);
    } catch (error: unknown) {
      setReservationError(getApiErrorMessage(error));
    } finally {
      mutationLock.current = false;

      setIsReserving(false);
    }
  };

  // ============================================
  // RELEASE UNPAID RESERVATION
  // ============================================

  const handleRelease = async (): Promise<void> => {
    if (!reservation || mutationLock.current) {
      return;
    }

    mutationLock.current = true;

    setIsReleasing(true);

    setReservationError(null);

    try {
      const result = await liveSessionService.cancelReservation(
        reservation.bookingId,

        reservation.reservationAttemptId,
      );

      if (result.booking.status !== "cancelled" && result.booking.status !== "expired") {
        setReservationError(
          "The reservation could not be released. Please check its current status.",
        );

        return;
      }

      setReservation(null);

      addToast(
        result.alreadyReleased
          ? "Reservation already released"
          : "Reservation released successfully",

        "success",
      );

      // Refresh actual available seats.

      setRefreshKey((previous) => previous + 1);
    } catch (error: unknown) {
      setReservationError(getApiErrorMessage(error));
    } finally {
      mutationLock.current = false;

      setIsReleasing(false);
    }
  };

  // ============================================
  // PAGE CONTENT
  // ============================================

  return (
    <div className="min-h-screen bg-slate-50 px-6 py-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* NAVIGATION */}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBack}
            disabled={isMutating}
            className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 transition hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ArrowLeft size={18} />
            Back to Live Sessions
          </button>

          {hasValidSessionId && (
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isLoading || isMutating}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          )}
        </div>

        {/* INVALID SESSION ID */}

        {!hasValidSessionId && (
          <div role="alert" className="rounded-xl border border-red-200 bg-white p-8 text-center">
            <AlertCircle size={30} className="mx-auto text-red-500" />

            <p className="mt-3 text-sm text-red-600">Invalid live session identifier.</p>
          </div>
        )}

        {/* LOADING */}

        {isLoading && (
          <div
            role="status"
            className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-12"
          >
            <LoaderCircle size={30} className="animate-spin text-indigo-600" />

            <p className="mt-3 text-sm text-slate-500">Loading live session details...</p>
          </div>
        )}

        {/* SESSION LOAD ERROR */}

        {loadError && (
          <div role="alert" className="rounded-xl border border-red-200 bg-white p-8 text-center">
            <AlertCircle size={30} className="mx-auto text-red-500" />

            <p className="mt-3 text-sm text-red-600">{loadError}</p>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={isMutating}
              className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Try Again
            </button>
          </div>
        )}

        {/* SESSION DETAILS AND RESERVATION */}

        {(session || reservation) && (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0">
              {session && <PublicLiveSessionDetails session={session} />}
            </div>

            {/* PRESERVE EXISTING RESERVATION
                EVEN IF SESSION REFRESH FAILS */}

            <aside className="lg:sticky lg:top-24">
              <LiveSessionReservationPanel
                session={session}
                reservation={reservation}
                isOwnSession={isOwnSession}
                isReserving={isReserving}
                isReleasing={isReleasing}
                error={reservationError}
                onReserve={handleReserve}
                onRelease={handleRelease}
              />
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
