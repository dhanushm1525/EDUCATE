import { useEffect, useState } from "react";

import { Link, useParams } from "react-router-dom";

import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  UserRound,
  Video,
} from "lucide-react";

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

  if (!liveSessionId || !userId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <AlertCircle size={32} className="mx-auto text-red-600" />

          <h1 className="mt-3 text-lg font-semibold text-red-800">Invalid Classroom Identity</h1>

          <p className="mt-2 text-sm text-red-700">
            Unable to identify the classroom or authenticated user.
          </p>

          <Link
            to={`/${role}`}
            className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600"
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
  liveSessionId,
  userId,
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
        // VALIDATE RESPONSE IDENTITY
        // ========================================

        if (
          result.liveSessionId !== liveSessionId.toLowerCase() ||
          result.userId !== userId.toLowerCase() ||
          result.status !== "live"
        ) {
          throw new Error("Invalid classroom access response.");
        }

        // ========================================
        // VALIDATE REQUESTED ENTRY ROLE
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
  // RETRY CLASSROOM AUTHORIZATION
  // ============================================

  const handleRetry = (): void => {
    if (isLoading) {
      return;
    }

    setRefreshKey((previous) => previous + 1);
  };

  // ============================================
  // CLASSROOM PAGE CONTENT
  // ============================================

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Classroom header */}

      <header className="border-b border-slate-800 bg-slate-900">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600">
              <Video size={24} />
            </div>

            <div>
              <p className="text-xs font-medium text-indigo-400">EDUCATE</p>

              <h1 className="text-lg font-semibold">Live Classroom</h1>
            </div>
          </div>

          <Link
            to={backPath}
            className="
              inline-flex items-center gap-2
              rounded-lg border border-slate-700
              px-4 py-2 text-sm text-slate-300
              transition hover:bg-slate-800
            "
          >
            <ArrowLeft size={17} />
            Back
          </Link>
        </div>
      </header>

      {/* Classroom access content */}

      <main className="mx-auto flex min-h-[75vh] max-w-7xl items-center justify-center px-6 py-12">
        {/* Authorization loading */}

        {isLoading && (
          <div role="status" className="text-center">
            <Loader2 size={42} className="mx-auto animate-spin text-indigo-400" />

            <h2 className="mt-5 text-xl font-semibold">Verifying Classroom Access</h2>

            <p className="mt-2 text-sm text-slate-400">Checking your classroom permissions...</p>
          </div>
        )}

        {/* Authorization failure */}

        {!isLoading && errorMessage && (
          <div
            role="alert"
            className="
              w-full max-w-md rounded-2xl
              border border-slate-800
              bg-slate-900 p-8 text-center
            "
          >
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-500/10">
              <AlertCircle size={34} className="text-red-400" />
            </div>

            <h2 className="mt-5 text-xl font-semibold">Unable to Enter Classroom</h2>

            <p className="mt-3 text-sm leading-relaxed text-slate-400">{errorMessage}</p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to={backPath}
                className="
                  rounded-lg border border-slate-700
                  px-4 py-2.5 text-sm font-semibold
                  text-slate-300 hover:bg-slate-800
                "
              >
                Go Back
              </Link>

              <button
                type="button"
                onClick={handleRetry}
                className="
                  inline-flex items-center gap-2
                  rounded-lg bg-indigo-600
                  px-4 py-2.5 text-sm font-semibold
                  text-white hover:bg-indigo-500
                "
              >
                <RefreshCw size={16} />
                Try Again
              </button>
            </div>
          </div>
        )}

        {/* Authorized classroom */}

        {!isLoading && !errorMessage && access && (
          <section className="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900 p-8">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10">
                <ShieldCheck size={30} className="text-emerald-400" />
              </div>

              <div>
                <p className="text-sm font-medium text-emerald-400">Classroom Access Verified</p>

                <h2 className="mt-1 break-words text-2xl font-bold">{access.title}</h2>
              </div>
            </div>

            {/* Classroom identity */}

            <div className="mt-6 space-y-4 rounded-xl border border-slate-800 bg-slate-950 p-5">
              <div className="flex items-center gap-3">
                <UserRound size={20} className="text-slate-400" />

                <div className="min-w-0">
                  <p className="text-xs text-slate-500">Signed in as</p>

                  <p className="mt-1 break-words text-sm font-semibold">{access.displayName}</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-slate-800 pt-4">
                <span className="text-sm text-slate-400">Classroom role</span>

                <span className="rounded-full bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-400">
                  {access.classroomRole === "host" ? "Host" : "Participant"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-slate-800 pt-4">
                <span className="text-sm text-slate-400">Session status</span>

                <span className="inline-flex items-center gap-2 rounded-full bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-400">
                  <span className="h-2 w-2 rounded-full bg-red-400" />
                  Live
                </span>
              </div>
            </div>

            {/* Access confirmation */}

            <div className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
              <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-400" />

              <p className="text-sm leading-relaxed text-emerald-300">
                You are authorized to enter this classroom. The real-time classroom connection is
                not available yet.
              </p>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
