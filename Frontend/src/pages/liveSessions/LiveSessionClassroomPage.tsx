import { useEffect, useState } from "react";

import { Link, useParams } from "react-router-dom";

import { AlertCircle, ArrowLeft, Loader2, RefreshCw, Video } from "lucide-react";

import LiveSessionClassroomRoom from "../../components/liveSessions/classroom/LiveSessionClassroomRoom";

import { liveSessionService } from "../../services/liveSession.service";

import { useAuthStore } from "../../store/authStore";

import { getApiErrorMessage } from "../../utils/apiError";

import type {
  LiveSessionClassroomAccess,
  LiveSessionClassroomRole,
} from "../../types/learnerLiveSession";

interface LiveSessionClassroomPageProps {
  role: "student" | "teacher";
  entryRole: LiveSessionClassroomRole;
}

interface ClassroomAccessContentProps extends LiveSessionClassroomPageProps {
  liveSessionId: string;
  userId: string;
}

interface ClassroomAccessRequestState {
  requestKey: string | null;
  access: LiveSessionClassroomAccess | null;
  errorMessage: string | null;
}

// ============================================
// CLASSROOM PAGE
// ============================================

export default function LiveSessionClassroomPage({
  role,
  entryRole,
}: LiveSessionClassroomPageProps) {
  const { liveSessionId } = useParams<{
    liveSessionId: string;
  }>();

  const userId = useAuthStore((state) => state.user?.id);

  // ============================================
  // VALIDATE CLASSROOM IDENTITY
  // ============================================

  if (!liveSessionId || !userId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-white">
        <div className="rounded-xl border border-red-500/20 bg-slate-900 p-6 text-center">
          <AlertCircle size={32} className="mx-auto text-red-400" />

          <h1 className="mt-3 text-lg font-semibold">Invalid Classroom Identity</h1>

          <p className="mt-2 text-sm text-slate-400">
            Unable to identify the classroom or authenticated user.
          </p>

          <Link
            to={`/${role}`}
            className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-indigo-400"
          >
            <ArrowLeft size={16} />
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <ClassroomAccessContent
      key={`${role}:${entryRole}:${userId}:${liveSessionId}`}
      role={role}
      entryRole={entryRole}
      userId={userId}
      liveSessionId={liveSessionId}
    />
  );
}

// ============================================
// CLASSROOM ACCESS CONTENT
// ============================================

function ClassroomAccessContent({
  role,
  entryRole,
  userId,
  liveSessionId,
}: ClassroomAccessContentProps) {
  const [refreshKey, setRefreshKey] = useState(0);

  const requestKey = `${liveSessionId}:${refreshKey}`;

  const [requestState, setRequestState] = useState<ClassroomAccessRequestState>({
    requestKey: null,
    access: null,
    errorMessage: null,
  });

  // ============================================
  // DERIVED REQUEST STATE
  // ============================================

  const isLoading = requestState.requestKey !== requestKey;

  const access = isLoading ? null : requestState.access;

  const errorMessage = isLoading ? null : requestState.errorMessage;

  // ============================================
  // RETURN NAVIGATION
  // ============================================

  const bookingsPath =
    role === "teacher" ? "/teacher/my-live-sessions" : "/student/my-live-sessions";

  const backPath =
    entryRole === "host" && role === "teacher"
      ? `/teacher/live-sessions/${liveSessionId}`
      : access?.bookingId
        ? `${bookingsPath}/${access.bookingId}`
        : bookingsPath;

  // ============================================
  // AUTHORIZE CLASSROOM ACCESS
  // ============================================

  useEffect(() => {
    let isActive = true;

    const authorizeClassroom = async (): Promise<void> => {
      try {
        const result = await liveSessionService.getClassroomAccess(liveSessionId);

        if (!isActive) {
          return;
        }

        // ========================================
        // VALIDATE CLASSROOM IDENTITY
        // ========================================

        if (
          result.liveSessionId !== liveSessionId.toLowerCase() ||
          result.userId !== userId.toLowerCase() ||
          result.status !== "live"
        ) {
          throw new Error("Invalid classroom access response.");
        }

        // ========================================
        // VALIDATE CLASSROOM ENTRY ROLE
        // ========================================

        if (result.classroomRole !== entryRole) {
          throw new Error("This classroom entry is not available for your role.");
        }

        setRequestState({
          requestKey,
          access: result,
          errorMessage: null,
        });
      } catch (error: unknown) {
        if (!isActive) {
          return;
        }

        setRequestState({
          requestKey,
          access: null,
          errorMessage: getApiErrorMessage(error),
        });
      }
    };

    void authorizeClassroom();

    return () => {
      isActive = false;
    };
  }, [liveSessionId, userId, entryRole, requestKey]);

  // ============================================
  // RETRY CLASSROOM ACCESS
  // ============================================

  const handleRetry = (): void => {
    if (isLoading) {
      return;
    }

    setRefreshKey((previous) => previous + 1);
  };

  // ============================================
  // CLASSROOM LAYOUT
  // ============================================

  return (
    <div className="flex h-dvh min-h-0 flex-col overflow-hidden bg-[#0d1220] text-white">
      {/* ============================================
          CLASSROOM HEADER
          ============================================ */}

      <header className="shrink-0 border-b border-slate-800/80 bg-[#111827]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600">
              <Video size={24} />
            </div>

            <div className="min-w-0">
              <p className="text-xs font-medium text-indigo-400">EDUCATE</p>

              <h1 className="truncate text-lg font-semibold">
                {access?.title ?? "Live Classroom"}
              </h1>
            </div>
          </div>

          {!access && (
            <Link
              to={backPath}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-300 transition hover:bg-slate-800"
            >
              <ArrowLeft size={17} />
              Go Back
            </Link>
          )}
        </div>
      </header>

      {/* ============================================
          MAIN CLASSROOM CONTENT
          ============================================ */}

      <main className="min-h-0 flex-1 overflow-auto p-2 sm:p-4">
        {/* AUTHORIZATION LOADING */}

        {isLoading && (
          <div
            role="status"
            className="flex min-h-[70vh] flex-col items-center justify-center text-center"
          >
            <Loader2 size={42} className="animate-spin text-indigo-400" />

            <h2 className="mt-5 text-xl font-semibold">Verifying Classroom Access</h2>

            <p className="mt-2 text-sm text-slate-400">Checking your classroom permissions...</p>
          </div>
        )}

        {/* AUTHORIZATION FAILURE */}

        {!isLoading && errorMessage && (
          <div className="flex min-h-[70vh] items-center justify-center">
            <div
              role="alert"
              className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center"
            >
              <AlertCircle size={42} className="mx-auto text-red-400" />

              <h2 className="mt-5 text-xl font-semibold">Unable to Enter Classroom</h2>

              <p className="mt-3 text-sm leading-relaxed text-slate-400">{errorMessage}</p>

              <button
                type="button"
                onClick={handleRetry}
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold hover:bg-indigo-500"
              >
                <RefreshCw size={16} />
                Try Again
              </button>
            </div>
          </div>
        )}

        {/* AUTHORIZED CLASSROOM CONNECTION */}

        {!isLoading && !errorMessage && access && (
          <LiveSessionClassroomRoom
            key={requestKey}
            access={access}
            backPath={backPath}
            onRetry={handleRetry}
          />
        )}
      </main>
    </div>
  );
}
