import { useEffect, useState } from "react";

import { useNavigate, useParams } from "react-router-dom";

import {
  ArrowLeft,
  Users,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Info,
} from "lucide-react";

import TeacherLayout from "../../components/teacher/layout/TeacherLayout";

import LiveSessionAttendanceTable from "../../components/teacher/liveSessions/LiveSessionAttendanceTable";

import LiveSessionStatusBadge from "../../components/teacher/liveSessions/LiveSessionStatusBadge";

import { Button } from "../../components/common/ui/Button";

import { LoadingState } from "../../components/common/ui/LoadingState";

import { ErrorState } from "../../components/common/ui/ErrorState";

import { EmptyState } from "../../components/common/ui/EmptyState";

import { teacherLiveSessionService } from "../../services/teacherLiveSession.service";

import { getApiErrorMessage } from "../../utils/apiError";

import type { LiveSession, LiveSessionAttendanceListResult } from "../../types/liveSession";

// ============================================
// CONSTANTS
// ============================================

const PAGE_SIZE = 10;

// ============================================
// ATTENDANCE LOAD STATE
// ============================================

interface AttendanceLoadState {
  requestKey: string;

  session: LiveSession | null;

  result: LiveSessionAttendanceListResult | null;

  error: string | null;
}

// ============================================
// ATTENDANCE PAGE
// ============================================

export default function TeacherLiveSessionAttendancePage() {
  const { liveSessionId } = useParams<{
    liveSessionId: string;
  }>();

  return <TeacherLiveSessionAttendanceContent key={liveSessionId} liveSessionId={liveSessionId} />;
}

// ============================================
// PAGE CONTENT PROPS
// ============================================

interface TeacherLiveSessionAttendanceContentProps {
  liveSessionId?: string;
}

// ============================================
// ATTENDANCE PAGE CONTENT
// ============================================

function TeacherLiveSessionAttendanceContent({
  liveSessionId,
}: TeacherLiveSessionAttendanceContentProps) {
  const navigate = useNavigate();

  const [page, setPage] = useState(1);

  const [refreshKey, setRefreshKey] = useState(0);

  const [loadState, setLoadState] = useState<AttendanceLoadState | null>(null);

  const hasValidSessionId =
    typeof liveSessionId === "string" && /^[a-fA-F0-9]{24}$/.test(liveSessionId);

  const requestKey = `${liveSessionId ?? ""}:${page}:${refreshKey}`;

  // ============================================
  // FETCH ATTENDANCE
  // ============================================

  useEffect(() => {
    if (!liveSessionId || !hasValidSessionId) {
      return;
    }

    let cancelled = false;

    const loadAttendance = async (): Promise<void> => {
      try {
        const [session, result] = await Promise.all([
          teacherLiveSessionService.getById(liveSessionId),

          teacherLiveSessionService.getAttendance(
            liveSessionId,

            {
              page,

              limit: PAGE_SIZE,
            },
          ),
        ]);

        if (cancelled) {
          return;
        }

        setLoadState({
          requestKey,

          session,

          result,

          error: null,
        });
      } catch (error: unknown) {
        if (cancelled) {
          return;
        }

        setLoadState({
          requestKey,

          session: null,

          result: null,

          error: getApiErrorMessage(error),
        });
      }
    };

    void loadAttendance();

    return () => {
      cancelled = true;
    };
  }, [liveSessionId, hasValidSessionId, page, requestKey]);

  // ============================================
  // DERIVED STATE
  // ============================================

  const currentState = loadState?.requestKey === requestKey ? loadState : null;

  const session = currentState?.session ?? null;

  const result = currentState?.result ?? null;

  const loadError = currentState?.error ?? null;

  const isLoading = hasValidSessionId && currentState === null;

  const attendance = result?.attendance ?? [];

  const pagination = result?.pagination ?? null;

  const totalPages = Math.max(1, pagination?.totalPages ?? 1);

  // ============================================
  // NAVIGATION
  // ============================================

  const handleBack = (): void => {
    if (liveSessionId && hasValidSessionId) {
      navigate(`/teacher/live-sessions/${liveSessionId}`);

      return;
    }

    navigate("/teacher/live-sessions");
  };

  // ============================================
  // REFRESH ATTENDANCE
  // ============================================

  const handleRefresh = (): void => {
    setRefreshKey((previous) => previous + 1);
  };

  // ============================================
  // PAGINATION
  // ============================================

  const handlePreviousPage = (): void => {
    setPage((previous) => Math.max(1, Math.min(previous - 1, totalPages)));
  };

  const handleNextPage = (): void => {
    setPage((previous) => Math.min(previous + 1, totalPages));
  };

  // ============================================
  // PAGE CONTENT
  // ============================================

  return (
    <TeacherLayout>
      <div className="mx-auto max-w-6xl space-y-6">
        {/* PAGE NAVIGATION */}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button type="button" variant="ghost" onClick={handleBack}>
            <ArrowLeft size={18} />
            Back to Session
          </Button>

          {hasValidSessionId && (
            <Button type="button" variant="secondary" onClick={handleRefresh} disabled={isLoading}>
              <RefreshCw size={16} />
              Refresh
            </Button>
          )}
        </div>

        {/* PAGE HEADER */}

        <div>
          <h1 className="text-2xl font-bold text-white">Session Attendance</h1>

          <p className="mt-2 text-sm text-slate-400">
            Review learner attendance and recorded participation duration.
          </p>
        </div>

        {/* INVALID SESSION ID */}

        {!hasValidSessionId && <ErrorState message="Invalid live session identifier." />}

        {/* LOADING STATE */}

        {isLoading && <LoadingState message="Loading session attendance..." />}

        {/* ERROR STATE */}

        {loadError && <ErrorState message={loadError} onRetry={handleRefresh} />}

        {/* SESSION INFORMATION */}

        {session && pagination && (
          <>
            <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <LiveSessionStatusBadge status={session.status} />

                  <h2 className="mt-3 wrap-break-word text-xl font-semibold text-white">
                    {session.title}
                  </h2>

                  <p className="mt-2 text-sm text-slate-400">Attendance Report</p>
                </div>

                <div className="flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-800/40 px-5 py-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400">
                    <Users size={23} />
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Recorded participants</p>

                    <p className="mt-1 text-2xl font-bold text-white">{pagination.total}</p>
                  </div>
                </div>
              </div>
            </section>

            {/* ATTENDANCE INFORMATION */}

            <div className="flex items-start gap-3 rounded-lg border border-blue-500/20 bg-blue-500/5 p-4">
              <Info size={19} className="mt-0.5 shrink-0 text-blue-400" />

              <p className="text-sm leading-relaxed text-slate-400">
                Attendance duration represents the time recorded by the server. Ongoing
                participation may not yet be included. Refresh to retrieve the latest records.
              </p>
            </div>

            {/* EMPTY STATE */}

            {attendance.length === 0 && (
              <EmptyState
                title={
                  pagination.total === 0 ? "No attendance recorded" : "No records on this page"
                }
                description={
                  pagination.total === 0
                    ? "Learner attendance will appear here once participation is recorded."
                    : "Return to the previous page to view available attendance records."
                }
                icon={<ClipboardList size={40} />}
                action={
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={page > 1 ? handlePreviousPage : handleRefresh}
                  >
                    {page > 1 ? <ChevronLeft size={16} /> : <RefreshCw size={16} />}

                    {page > 1 ? "Previous Page" : "Refresh Attendance"}
                  </Button>
                }
              />
            )}

            {/* ATTENDANCE TABLE */}

            {attendance.length > 0 && <LiveSessionAttendanceTable attendance={attendance} />}

            {/* PAGINATION */}

            {(pagination.totalPages > 1 || page > 1) && (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900 px-5 py-4">
                <p className="text-sm text-slate-400">
                  Page <span className="font-medium text-white">{page}</span> of {totalPages}
                </p>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={isLoading || page <= 1}
                    onClick={handlePreviousPage}
                  >
                    <ChevronLeft size={17} />
                    Previous
                  </Button>

                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={isLoading || page >= totalPages}
                    onClick={handleNextPage}
                  >
                    Next
                    <ChevronRight size={17} />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </TeacherLayout>
  );
}
