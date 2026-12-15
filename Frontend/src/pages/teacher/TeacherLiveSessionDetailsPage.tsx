import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Pencil,
  Send,
  RefreshCw,
  AlertCircle,
  XCircle,
  PlayCircle,
  StopCircle,
  ClipboardList,
  Video,
  type LucideIcon,
} from "lucide-react";

import TeacherLayout from "../../components/teacher/layout/TeacherLayout";
import LiveSessionDetails from "../../components/teacher/liveSessions/LiveSessionDetails";
import LiveSessionLifecycleDetails from "../../components/teacher/liveSessions/LiveSessionLifecycleDetails";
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
  canStartLiveSession,
  canEndLiveSession,
} from "../../utils/liveSessionStatus";

import type { LiveSession, CancelLiveSessionResult } from "../../types/liveSession";

// ============================================
// LIFECYCLE ACTION CONFIGURATION
// ============================================

interface LifecycleAction {
  id: string;
  label: string;
  modalTitle: string;
  description: string;
  confirmationMessage: string;
  warning: string;
  confirmationLabel: string;
  processingLabel: string;
  successMessage: string;
  variant: "primary" | "danger";
  icon: LucideIcon;
  isAllowed: (session: LiveSession) => boolean;
  execute: (liveSessionId: string) => Promise<LiveSession>;
}

// ============================================
// AVAILABLE LIFECYCLE ACTIONS
// ============================================

const LIFECYCLE_ACTIONS: readonly LifecycleAction[] = [
  {
    id: "publish",
    label: "Publish Session",
    modalTitle: "Publish Live Session",
    description: "Make this session available to learners.",
    confirmationMessage: "Are you sure you want to publish this live session?",
    warning:
      "Learners can discover and book this session after publication. Editing will be restricted once booking activity begins.",
    confirmationLabel: "Confirm Publish",
    processingLabel: "Publishing...",
    successMessage: "Live session published successfully",
    variant: "primary",
    icon: Send,
    isAllowed: canPublishLiveSession,
    execute: teacherLiveSessionService.publish,
  },
  {
    id: "start",
    label: "Start Session",
    modalTitle: "Start Live Session",
    description: "Change this scheduled session to live.",
    confirmationMessage: "Are you ready to start this live session?",
    warning:
      "The session can only be started during its scheduled time. Once started, eligible learners can access the classroom when classroom integration is available.",
    confirmationLabel: "Confirm Start",
    processingLabel: "Starting...",
    successMessage: "Live session started successfully",
    variant: "primary",
    icon: PlayCircle,
    isAllowed: canStartLiveSession,
    execute: teacherLiveSessionService.start,
  },
  {
    id: "end",
    label: "End Session",
    modalTitle: "End Live Session",
    description: "End the ongoing live session.",
    confirmationMessage: "Are you sure you want to end this live session?",
    warning:
      "Ending the session closes the active classroom and marks the session as completed. This session cannot be restarted.",
    confirmationLabel: "Confirm End",
    processingLabel: "Ending...",
    successMessage: "Live session ended successfully",
    variant: "danger",
    icon: StopCircle,
    isAllowed: canEndLiveSession,
    execute: teacherLiveSessionService.end,
  },
];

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
// TEACHER LIVE SESSION DETAILS CONTENT
// ============================================

function TeacherLiveSessionDetailsContent({
  liveSessionId,
}: TeacherLiveSessionDetailsContentProps) {
  const navigate = useNavigate();

  const addToast = useToastStore((state) => state.addToast);

  const [refreshKey, setRefreshKey] = useState(0);

  const [loadState, setLoadState] = useState<LiveSessionDetailsLoadState | null>(null);

  // ============================================
  // LIFECYCLE ACTION STATE
  // ============================================

  const [selectedAction, setSelectedAction] = useState<LifecycleAction | null>(null);

  const [isExecutingAction, setIsExecutingAction] = useState(false);

  const [actionError, setActionError] = useState<string | null>(null);

  // ============================================
  // CANCELLATION STATE
  // ============================================

  const [showCancelModal, setShowCancelModal] = useState(false);

  const [isCancelling, setIsCancelling] = useState(false);

  const [cancelError, setCancelError] = useState<string | null>(null);

  const [cancellationResult, setCancellationResult] = useState<CancelLiveSessionResult | null>(
    null,
  );

  // ============================================
  // MUTATION LOCK
  // ============================================

  const mutationLock = useRef(false);

  const isMutating = isExecutingAction || isCancelling;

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

  const availableActions = session
    ? LIFECYCLE_ACTIONS.filter((action) => action.isAllowed(session))
    : [];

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
  // ENTER HOST CLASSROOM
  // ============================================

  const handleEnterClassroom = (): void => {
    if (
      !session ||
      session.status !== "live" ||
      mutationLock.current ||
      selectedAction ||
      showCancelModal ||
      cancellationResult
    ) {
      return;
    }

    navigate(`/teacher/live-sessions/${session.liveSessionId}/classroom`);
  };

  // ============================================
  // VIEW SESSION ATTENDANCE
  // ============================================

  const handleViewAttendance = (): void => {
    if (!session || mutationLock.current) {
      return;
    }

    navigate(`/teacher/live-sessions/${session.liveSessionId}/attendance`);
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
  // OPEN LIFECYCLE CONFIRMATION MODAL
  // ============================================

  const handleOpenAction = (action: LifecycleAction): void => {
    if (
      !session ||
      !action.isAllowed(session) ||
      mutationLock.current ||
      showCancelModal ||
      cancellationResult
    ) {
      return;
    }

    setActionError(null);

    setSelectedAction(action);
  };

  // ============================================
  // CLOSE LIFECYCLE CONFIRMATION MODAL
  // ============================================

  const handleCloseAction = (): void => {
    if (mutationLock.current) {
      return;
    }

    setSelectedAction(null);

    setActionError(null);
  };

  // ============================================
  // EXECUTE LIFECYCLE ACTION
  // ============================================

  const handleExecuteAction = async (): Promise<void> => {
    if (
      !session ||
      !selectedAction ||
      !selectedAction.isAllowed(session) ||
      mutationLock.current ||
      cancellationResult
    ) {
      return;
    }

    mutationLock.current = true;

    setIsExecutingAction(true);

    setActionError(null);

    try {
      const updatedSession = await selectedAction.execute(session.liveSessionId);

      setLoadState({
        requestKey,

        session: updatedSession,

        error: null,
      });

      addToast(selectedAction.successMessage, "success");

      setSelectedAction(null);
    } catch (error: unknown) {
      setActionError(getApiErrorMessage(error));
    } finally {
      mutationLock.current = false;

      setIsExecutingAction(false);
    }
  };

  // ============================================
  // OPEN CANCEL MODAL
  // ============================================

  const handleOpenCancelModal = (): void => {
    if (
      !session ||
      !canCancelLiveSession(session) ||
      mutationLock.current ||
      selectedAction ||
      cancellationResult
    ) {
      return;
    }

    setCancelError(null);

    setShowCancelModal(true);
  };

  // ============================================
  // CLOSE CANCEL MODAL
  // ============================================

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

      setCancellationResult(result);

      setShowCancelModal(false);

      addToast(
        result.alreadyCancelled
          ? "Live session is already cancelled"
          : "Live session cancelled successfully",

        result.alreadyCancelled ? "info" : "success",
      );

      // Reload the authoritative session without losing refund summary.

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

        {/* CANCELLATION REFUND SUMMARY */}

        {cancellationResult && <LiveSessionRefundSummary result={cancellationResult} />}

        {/* LOADING */}

        {isLoading && <LoadingState message="Loading live session details..." />}

        {/* LOAD ERROR */}

        {loadError && <ErrorState message={loadError} onRetry={handleRefresh} />}

        {/* SESSION DETAILS */}

        {session && (
          <>
            <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
              <div className="min-w-0">
                <LiveSessionStatusBadge status={session.status} />

                <h1 className="mt-4 wrap-break-word text-2xl font-bold text-white">
                  {session.title}
                </h1>

                <p className="mt-2 text-sm text-slate-400">
                  Manage your live session, scheduling and availability.
                </p>
              </div>

              {/* SESSION MANAGEMENT ACTIONS */}

              {!cancellationResult && (
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  {/* HOST CLASSROOM ACCESS */}

                  {session.status === "live" && (
                    <Button
                      type="button"
                      variant="primary"
                      onClick={handleEnterClassroom}
                      disabled={isMutating || Boolean(selectedAction) || showCancelModal}
                    >
                      <Video size={17} />
                      Enter Classroom
                    </Button>
                  )}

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

                  {/* LIFECYCLE ACTIONS */}

                  {availableActions.map((action) => {
                    const Icon = action.icon;

                    return (
                      <Button
                        key={action.id}
                        type="button"
                        variant={action.variant}
                        disabled={isMutating}
                        onClick={() => {
                          handleOpenAction(action);
                        }}
                      >
                        <Icon size={17} />

                        {action.label}
                      </Button>
                    );
                  })}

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

              {/* ATTENDANCE ACCESS */}

              <div className="mt-4">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleViewAttendance}
                  disabled={isMutating}
                >
                  <ClipboardList size={17} />
                  View Attendance
                </Button>
              </div>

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

              {/* SCHEDULED INFORMATION */}

              {session.status === "scheduled" && (
                <div className="mt-5 flex items-start gap-3 rounded-lg border border-blue-500/20 bg-blue-500/5 p-4">
                  <AlertCircle size={19} className="mt-0.5 shrink-0 text-blue-400" />

                  <p className="text-sm leading-relaxed text-slate-300">
                    This session can only be started between its scheduled start and end times.
                  </p>
                </div>
              )}

              {/* LIVE INFORMATION */}

              {session.status === "live" && (
                <div className="mt-5 flex items-center gap-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4">
                  <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-emerald-400" />

                  <p className="text-sm font-medium text-emerald-400">
                    This session is currently live.
                  </p>
                </div>
              )}
            </section>

            {/* ACTUAL SESSION TIMING */}

            <LiveSessionLifecycleDetails session={session} />

            {/* GENERAL SESSION INFORMATION */}

            <LiveSessionDetails session={session} />
          </>
        )}
      </div>

      {/* ============================================
          LIFECYCLE CONFIRMATION MODAL
      ============================================ */}

      {selectedAction && (
        <Modal
          open={true}
          onClose={handleCloseAction}
          title={selectedAction.modalTitle}
          description={selectedAction.description}
        >
          <div className="space-y-5">
            {/* SESSION INFORMATION */}

            <div className="rounded-lg border border-slate-800 bg-slate-800/40 p-4">
              <h3 className="font-medium text-white">{session?.title}</h3>

              <p className="mt-2 text-sm text-slate-400">{selectedAction.confirmationMessage}</p>
            </div>

            {/* ACTION WARNING */}

            <div className="flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-4">
              <AlertCircle size={19} className="mt-0.5 shrink-0 text-amber-400" />

              <p className="text-sm leading-relaxed text-slate-300">{selectedAction.warning}</p>
            </div>

            {/* API ERROR */}

            {actionError && (
              <div
                role="alert"
                className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
              >
                <p>{actionError}</p>

                <p className="mt-2 text-xs">
                  If the outcome is uncertain, close this dialog and refresh the session before
                  retrying.
                </p>
              </div>
            )}

            {/* CONFIRMATION ACTIONS */}

            <div className="flex flex-wrap justify-end gap-3">
              <Button
                type="button"
                variant="secondary"
                onClick={handleCloseAction}
                disabled={isMutating}
              >
                Go Back
              </Button>

              <Button
                type="button"
                variant={selectedAction.variant}
                loading={isExecutingAction}
                disabled={!session || !selectedAction.isAllowed(session) || isMutating}
                onClick={() => {
                  void handleExecuteAction();
                }}
              >
                {isExecutingAction
                  ? selectedAction.processingLabel
                  : selectedAction.confirmationLabel}
              </Button>
            </div>
          </div>
        </Modal>
      )}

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
