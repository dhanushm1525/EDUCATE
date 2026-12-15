import { useEffect, useRef, useState } from "react";

import { useNavigate, useParams } from "react-router-dom";

import { ArrowLeft, Pencil, Send, RefreshCw, AlertCircle, XCircle } from "lucide-react";

import TeacherLayout from "../../components/teacher/layout/TeacherLayout";

import LiveSessionDetails from "../../components/teacher/liveSessions/LiveSessionDetails";

import LiveSessionStatusBadge from "../../components/teacher/liveSessions/LiveSessionStatusBadge";

import CancelLiveSessionModal from "../../components/teacher/liveSessions/CancelLiveSessionModal";

import LiveSessionRefundSummary from "../../components/teacher/liveSessions/LiveSessionRefundSummary";

import { Button } from "../../components/common/ui/Button";

import { Modal } from "../../components/common/ui/Modal";

import { LoadingState } from "../../components/common/ui/LoadingState";

import { ErrorState } from "../../components/common/ui/ErrorState";

import { teacherLiveSessionService } from "../../services/teacherLiveSession.service";

import { useToastStore } from "../../store/toastStore";

import { getApiErrorMessage } from "../../utils/apiError";

import {
  canEditLiveSession,
  canPublishLiveSession,
  canCancelLiveSession,
} from "../../utils/liveSessionStatus";

import type { LiveSession, CancelLiveSessionResult } from "../../types/liveSession";

// ============================================
// PAGE LOAD STATE
// ============================================

interface LiveSessionDetailsLoadState {
  requestKey: string;

  session: LiveSession | null;

  error: string | null;
}

// ============================================
// DETAILS PAGE
// ============================================

export default function TeacherLiveSessionDetailsPage() {
  const { liveSessionId } = useParams<{
    liveSessionId: string;
  }>();

  return <TeacherLiveSessionDetailsContent key={liveSessionId} liveSessionId={liveSessionId} />;
}

// ============================================
// PAGE CONTENT PROPS
// ============================================

interface TeacherLiveSessionDetailsContentProps {
  liveSessionId?: string;
}

// ============================================
// DETAILS PAGE CONTENT
// ============================================

function TeacherLiveSessionDetailsContent({
  liveSessionId,
}: TeacherLiveSessionDetailsContentProps) {
  const navigate = useNavigate();

  const addToast = useToastStore((state) => state.addToast);

  const [refreshKey, setRefreshKey] = useState(0);

  const [loadState, setLoadState] = useState<LiveSessionDetailsLoadState | null>(null);

  // PUBLISH STATE

  const [showPublishModal, setShowPublishModal] = useState(false);

  const [isPublishing, setIsPublishing] = useState(false);

  const [publishError, setPublishError] = useState<string | null>(null);

  // CANCELLATION STATE

  const [showCancelModal, setShowCancelModal] = useState(false);

  const [isCancelling, setIsCancelling] = useState(false);

  const [cancelError, setCancelError] = useState<string | null>(null);

  const [cancellationResult, setCancellationResult] = useState<CancelLiveSessionResult | null>(
    null,
  );

  // PREVENT CONCURRENT SESSION MUTATIONS

  const mutationLock = useRef(false);

  const isMutating = isPublishing || isCancelling;

  const requestKey = `${liveSessionId ?? ""}:${refreshKey}`;

  const hasValidSessionId =
    typeof liveSessionId === "string" && /^[a-fA-F0-9]{24}$/.test(liveSessionId);

  // ============================================
  // LOAD LIVE SESSION
  // ============================================

  useEffect(() => {
    if (!liveSessionId || !hasValidSessionId) {
      return;
    }

    let cancelled = false;

    const loadSession = async (): Promise<void> => {
      try {
        const session = await teacherLiveSessionService.getById(liveSessionId);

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

  // ============================================
  // NAVIGATION
  // ============================================

  const handleBack = (): void => {
    if (mutationLock.current) {
      return;
    }

    navigate("/teacher/live-sessions");
  };

  const handleEdit = (): void => {
    if (!session || !canEditLiveSession(session) || mutationLock.current) {
      return;
    }

    navigate(`/teacher/live-sessions/${session.liveSessionId}/edit`);
  };

  // ============================================
  // REFRESH SESSION INFORMATION
  // ============================================

  const handleRefresh = (): void => {
    if (mutationLock.current) {
      return;
    }

    setRefreshKey((previous) => previous + 1);
  };

  // ============================================
  // PUBLISH MODAL
  // ============================================

  const handleOpenPublishModal = (): void => {
    if (!session || !canPublishLiveSession(session) || mutationLock.current) {
      return;
    }

    setPublishError(null);

    setShowPublishModal(true);
  };

  const handleClosePublishModal = (): void => {
    if (mutationLock.current) {
      return;
    }

    setShowPublishModal(false);

    setPublishError(null);
  };

  // ============================================
  // PUBLISH LIVE SESSION
  // ============================================

  const handlePublish = async (): Promise<void> => {
    if (!session || !canPublishLiveSession(session) || mutationLock.current) {
      return;
    }

    mutationLock.current = true;

    setIsPublishing(true);

    setPublishError(null);

    try {
      const publishedSession = await teacherLiveSessionService.publish(session.liveSessionId);

      setLoadState({
        requestKey,

        session: publishedSession,

        error: null,
      });

      setShowPublishModal(false);

      addToast("Live session published successfully", "success");
    } catch (error: unknown) {
      setPublishError(getApiErrorMessage(error));
    } finally {
      mutationLock.current = false;

      setIsPublishing(false);
    }
  };

  // ============================================
  // CANCEL MODAL
  // ============================================

  const handleOpenCancelModal = (): void => {
    if (!session || !canCancelLiveSession(session) || mutationLock.current || cancellationResult) {
      return;
    }

    setCancelError(null);

    setShowCancelModal(true);
  };

  const handleCloseCancelModal = (): void => {
    if (mutationLock.current) {
      return;
    }

    setShowCancelModal(false);

    setCancelError(null);
  };

  // ============================================
  // CANCEL LIVE SESSION
  // ============================================

  const handleCancel = async (reason: string): Promise<void> => {
    if (!session || !canCancelLiveSession(session) || mutationLock.current || cancellationResult) {
      return;
    }

    mutationLock.current = true;

    setIsCancelling(true);

    setCancelError(null);

    try {
      const result = await teacherLiveSessionService.cancel(
        session.liveSessionId,

        {
          reason,
        },
      );

      // Preserve the refund summary returned
      // by the cancellation operation.

      setCancellationResult(result);

      setShowCancelModal(false);

      addToast(
        result.alreadyCancelled
          ? "Live session is already cancelled"
          : "Live session cancelled successfully",
        result.alreadyCancelled ? "info" : "success",
      );

      // Retrieve the authoritative updated
      // session from the backend.

      setRefreshKey((previous) => previous + 1);
    } catch (error: unknown) {
      setCancelError(getApiErrorMessage(error));
    } finally {
      mutationLock.current = false;

      setIsCancelling(false);
    }
  };

  // ============================================
  // PAGE CONTENT
  // ============================================

  return (
    <TeacherLayout>
      <div className="mx-auto max-w-6xl space-y-6">
        {/* NAVIGATION */}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button type="button" variant="ghost" onClick={handleBack} disabled={isMutating}>
            <ArrowLeft size={18} />
            Back to Live Sessions
          </Button>

          {session && (
            <Button type="button" variant="secondary" onClick={handleRefresh} disabled={isMutating}>
              <RefreshCw size={16} />
              Refresh
            </Button>
          )}
        </div>

        {/* INVALID SESSION ID */}

        {!hasValidSessionId && <ErrorState message="Invalid live session identifier." />}

        {/* REFUND SUMMARY */}

        {cancellationResult && <LiveSessionRefundSummary result={cancellationResult} />}

        {/* LOADING */}

        {isLoading && <LoadingState message="Loading live session details..." />}

        {/* FETCH ERROR */}

        {loadError && <ErrorState message={loadError} onRetry={handleRefresh} />}

        {/* SESSION DETAILS */}

        {session && (
          <>
            <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <LiveSessionStatusBadge status={session.status} />

                  <h1 className="mt-4 wrap-break-word text-2xl font-bold text-white">
                    {session.title}
                  </h1>

                  <p className="mt-2 text-sm text-slate-400">
                    Manage your live session, scheduling and availability.
                  </p>
                </div>
              </div>

              {/* SESSION ACTIONS */}

              {!cancellationResult && (
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  {/* EDIT SESSION */}

                  {canEditLiveSession(session) && (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={handleEdit}
                      disabled={isMutating}
                    >
                      <Pencil size={16} />
                      Edit Session
                    </Button>
                  )}

                  {/* PUBLISH SESSION */}

                  {canPublishLiveSession(session) && (
                    <Button type="button" onClick={handleOpenPublishModal} disabled={isMutating}>
                      <Send size={16} />
                      Publish Session
                    </Button>
                  )}

                  {/* CANCEL SESSION */}

                  {canCancelLiveSession(session) && (
                    <Button
                      type="button"
                      variant="danger"
                      onClick={handleOpenCancelModal}
                      disabled={isMutating}
                    >
                      <XCircle size={16} />
                      Cancel Session
                    </Button>
                  )}
                </div>
              )}

              {/* DRAFT INFORMATION */}

              {session.status === "draft" && (
                <div className="mt-5 flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-4">
                  <AlertCircle size={19} className="mt-0.5 shrink-0 text-amber-400" />

                  <p className="text-sm leading-relaxed text-amber-200">
                    This session is currently a draft. Learners cannot discover or book it until it
                    is published.
                  </p>
                </div>
              )}
            </section>

            <LiveSessionDetails session={session} />
          </>
        )}
      </div>

      {/* ============================================
          PUBLISH CONFIRMATION MODAL
      ============================================ */}

      <Modal
        open={showPublishModal}
        onClose={handleClosePublishModal}
        title="Publish Live Session"
        description="Make this session available to learners."
      >
        <div className="space-y-5">
          <div className="rounded-lg border border-slate-800 bg-slate-800/40 p-4">
            <p className="text-sm font-medium text-white">{session?.title}</p>

            <p className="mt-2 text-sm text-slate-400">
              Are you sure you want to publish this live session?
            </p>
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-4">
            <AlertCircle size={19} className="mt-0.5 shrink-0 text-amber-400" />

            <p className="text-sm leading-relaxed text-amber-200">
              Once published, learners can discover and book this session. Editing will be
              restricted after booking activity begins.
            </p>
          </div>

          {publishError && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
            >
              {publishError}
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={handleClosePublishModal}
              disabled={isMutating}
            >
              Back
            </Button>

            <Button
              type="button"
              loading={isPublishing}
              disabled={!session || !canPublishLiveSession(session) || isMutating}
              onClick={() => {
                void handlePublish();
              }}
            >
              {!isPublishing && <Send size={16} />}

              {isPublishing ? "Publishing..." : "Confirm Publish"}
            </Button>
          </div>
        </div>
      </Modal>

      {/* ============================================
          CANCELLATION CONFIRMATION MODAL
      ============================================ */}

      {showCancelModal && session && (
        <CancelLiveSessionModal
          session={session}
          isCancelling={isCancelling}
          error={cancelError}
          onClose={handleCloseCancelModal}
          onConfirm={handleCancel}
        />
      )}
    </TeacherLayout>
  );
}
