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
  CheckCircle,
  type LucideIcon,
} from "lucide-react";

import TeacherLayout from "../../components/teacher/layout/TeacherLayout";
import LiveSessionDetails from "../../components/teacher/liveSessions/LiveSessionDetails";
import LiveSessionLifecycleDetails from "../../components/teacher/liveSessions/LiveSessionLifecycleDetails";
import LiveSessionStatusBadge from "../../components/teacher/liveSessions/LiveSessionStatusBadge";
import CancelLiveSessionModal from "../../components/teacher/liveSessions/CancelLiveSessionModal";
import LiveSessionRefundSummary from "../../components/teacher/liveSessions/LiveSessionRefundSummary";
import EarningsReleaseRequestModal from "../../components/teacher/liveSessions/EarningsReleaseRequestModal";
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
      "The session can only be started during its scheduled time. Once started, eligible learners can access the classroom.",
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
      "Ending the session closes the active classroom and marks it as completed. If the required teaching duration has not been met, your earnings may require administrative review.",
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
// DATE DISPLAY HELPER
// ============================================

function formatReviewDate(value: string): string {
  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
}

// ============================================
// TEACHER LIVE SESSION DETAILS PAGE
// ============================================

export default function TeacherLiveSessionDetailsPage() {
  const { liveSessionId } = useParams<{ liveSessionId: string }>();

  return <TeacherLiveSessionDetailsContent key={liveSessionId} liveSessionId={liveSessionId} />;
}

// ============================================
// DETAILS CONTENT PROPS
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
  // EARNINGS RELEASE REQUEST STATE
  // ============================================

  const [showReleaseRequestModal, setShowReleaseRequestModal] = useState(false);
  const [isRequestingRelease, setIsRequestingRelease] = useState(false);
  const [releaseRequestError, setReleaseRequestError] = useState<string | null>(null);

  // ============================================
  // MUTATION LOCK
  // ============================================

  const mutationLock = useRef(false);

  const isMutating = isExecutingAction || isCancelling || isRequestingRelease;
  const isModalOpen = Boolean(selectedAction) || showCancelModal || showReleaseRequestModal;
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

        setLoadState({ requestKey, session, error: null });
      } catch (error: unknown) {
        if (cancelled) {
          return;
        }

        setLoadState({ requestKey, session: null, error: getApiErrorMessage(error) });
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
  // EARNINGS RELEASE REQUEST STATUS
  // ============================================

  const hasReleaseRequest = Boolean(
    session?.earningsReleaseRequestedAt || session?.earningsReleaseRequestReason,
  );
  const hasAdministrativeDecision = Boolean(
    session?.completionReviewedAt || session?.completionReviewReason,
  );
  const isSettlementRejected = session?.completionStatus === "rejected";
  const isSettlementApproved =
    session?.completionStatus === "validated" &&
    Boolean(session.earningsReleasedAt) &&
    hasAdministrativeDecision;

  const canRequestEarningsRelease =
    session !== null &&
    session.status === "completed" &&
    session.completionStatus === "review_required" &&
    session.confirmedSeats > 0 &&
    !session.earningsReleasedAt &&
    !session.completionValidatedAt &&
    !hasAdministrativeDecision &&
    !hasReleaseRequest;

  // ============================================
  // NAVIGATION
  // ============================================

  const handleBack = (): void => {
    if (mutationLock.current || isModalOpen) {
      return;
    }

    navigate("/teacher/live-sessions");
  };

  const handleEdit = (): void => {
    if (!session || !canEditLiveSession(session) || mutationLock.current || isModalOpen) {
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
      isModalOpen ||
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
    if (!session || mutationLock.current || isModalOpen) {
      return;
    }

    navigate(`/teacher/live-sessions/${session.liveSessionId}/attendance`);
  };

  // ============================================
  // VIEW FINANCIAL DASHBOARD
  // ============================================

  const handleViewFinance = (): void => {
    if (mutationLock.current || isModalOpen) {
      return;
    }

    navigate("/teacher/finance");
  };

  // ============================================
  // REFRESH SESSION
  // ============================================

  const handleRefresh = (): void => {
    if (mutationLock.current || isModalOpen) {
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
      isModalOpen ||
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

      setLoadState({ requestKey, session: updatedSession, error: null });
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
  // OPEN CANCELLATION MODAL
  // ============================================

  const handleOpenCancelModal = (): void => {
    if (
      !session ||
      !canCancelLiveSession(session) ||
      mutationLock.current ||
      isModalOpen ||
      cancellationResult
    ) {
      return;
    }

    setCancelError(null);
    setShowCancelModal(true);
  };

  // ============================================
  // CLOSE CANCELLATION MODAL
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
      const result = await teacherLiveSessionService.cancel(session.liveSessionId, { reason });

      setCancellationResult(result);
      setShowCancelModal(false);

      addToast(
        result.alreadyCancelled
          ? "Live session is already cancelled"
          : "Live session cancelled successfully",
        result.alreadyCancelled ? "info" : "success",
      );

      setRefreshKey((previous) => previous + 1);
    } catch (error: unknown) {
      setCancelError(getApiErrorMessage(error));
    } finally {
      mutationLock.current = false;
      setIsCancelling(false);
    }
  };

  // ============================================
  // OPEN EARNINGS RELEASE REQUEST MODAL
  // ============================================

  const handleOpenReleaseRequestModal = (): void => {
    if (!canRequestEarningsRelease || mutationLock.current || isModalOpen) {
      return;
    }

    setReleaseRequestError(null);
    setShowReleaseRequestModal(true);
  };

  // ============================================
  // CLOSE EARNINGS RELEASE REQUEST MODAL
  // ============================================

  const handleCloseReleaseRequestModal = (): void => {
    if (mutationLock.current) {
      return;
    }

    setShowReleaseRequestModal(false);
    setReleaseRequestError(null);
  };

  // ============================================
  // SUBMIT EARNINGS RELEASE REQUEST
  // ============================================

  const handleRequestEarningsRelease = async (reason: string): Promise<void> => {
    if (!session || !canRequestEarningsRelease || mutationLock.current) {
      return;
    }

    mutationLock.current = true;
    setIsRequestingRelease(true);
    setReleaseRequestError(null);

    try {
      const result = await teacherLiveSessionService.requestEarningsRelease(session.liveSessionId, {
        reason,
      });

      setLoadState({
        requestKey,
        session: {
          ...session,
          completionStatus: result.completionStatus,
          earningsReleaseRequestReason: result.earningsReleaseRequestReason,
          earningsReleaseRequestedAt: result.earningsReleaseRequestedAt,
        },
        error: null,
      });

      setShowReleaseRequestModal(false);
      addToast("Earnings release request submitted successfully", "success");
      setRefreshKey((previous) => previous + 1);
    } catch (error: unknown) {
      setReleaseRequestError(getApiErrorMessage(error));
    } finally {
      mutationLock.current = false;
      setIsRequestingRelease(false);
    }
  };

  // ============================================
  // PAGE CONTENT
  // ============================================

  return (
    <TeacherLayout>
      <div className="mx-auto max-w-6xl space-y-6">
        {/* ========================================
            NAVIGATION
        ======================================== */}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            onClick={handleBack}
            disabled={isMutating || isModalOpen}
          >
            <ArrowLeft size={18} />
            Back to Live Sessions
          </Button>

          {session && (
            <Button
              type="button"
              variant="secondary"
              onClick={handleRefresh}
              disabled={isMutating || isModalOpen}
            >
              <RefreshCw size={16} />
              Refresh
            </Button>
          )}
        </div>

        {/* INVALID SESSION */}
        {!hasValidSessionId && <ErrorState message="Invalid live session identifier." />}

        {/* CANCELLATION REFUND RESULT */}
        {cancellationResult && <LiveSessionRefundSummary result={cancellationResult} />}

        {/* LOADING */}
        {isLoading && <LoadingState message="Loading live session details..." />}

        {/* LOAD ERROR */}
        {loadError && <ErrorState message={loadError} onRetry={handleRefresh} />}

        {/* ========================================
            SESSION DETAILS
        ======================================== */}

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

              {/* ====================================
                  SESSION MANAGEMENT ACTIONS
              ==================================== */}

              {!cancellationResult && (
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  {/* HOST CLASSROOM */}
                  {session.status === "live" && (
                    <Button
                      type="button"
                      variant="primary"
                      onClick={handleEnterClassroom}
                      disabled={isMutating || isModalOpen}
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
                      disabled={isMutating || isModalOpen}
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
                        disabled={isMutating || isModalOpen}
                        onClick={() => handleOpenAction(action)}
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
                      disabled={isMutating || isModalOpen}
                    >
                      <XCircle size={16} />
                      Cancel Session
                    </Button>
                  )}
                </div>
              )}

              {/* VIEW ATTENDANCE */}
              <div className="mt-4">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleViewAttendance}
                  disabled={isMutating || isModalOpen}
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

              {/* SETTLEMENT EVALUATION PENDING */}
              {session.status === "completed" && session.completionStatus === "not_evaluated" && (
                <div className="mt-5 flex items-start gap-3 rounded-lg border border-blue-500/20 bg-blue-500/5 p-4">
                  <AlertCircle size={19} className="mt-0.5 shrink-0 text-blue-400" />
                  <p className="text-sm leading-relaxed text-slate-300">
                    Session completion is being evaluated. Refresh this page after a short time to
                    view your earnings settlement status.
                  </p>
                </div>
              )}
            </section>

            {/* ACTUAL SESSION TIMING */}
            <LiveSessionLifecycleDetails session={session} />

            {/* ====================================
                EARNINGS RELEASE AND REVIEW
            ==================================== */}

            {session.status === "completed" &&
              (session.completionStatus === "review_required" ||
                isSettlementRejected ||
                hasReleaseRequest ||
                hasAdministrativeDecision) && (
                <section className="space-y-5 rounded-xl border border-slate-800 bg-slate-900 p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-semibold text-white">Earnings Release Request</h2>
                      <p className="mt-1 text-sm text-slate-400">
                        Track the administrative review of your session earnings.
                      </p>
                    </div>

                    {/* SETTLEMENT STATUS BADGE */}
                    {isSettlementRejected ? (
                      <span className="rounded-full bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-400">
                        Settlement Rejected
                      </span>
                    ) : session.earningsReleasedAt ? (
                      <span className="rounded-full bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-400">
                        Earnings Released
                      </span>
                    ) : hasReleaseRequest ? (
                      <span className="rounded-full bg-blue-500/10 px-3 py-1.5 text-xs font-medium text-blue-400">
                        Request Submitted
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-400">
                        Review Required
                      </span>
                    )}
                  </div>

                  {/* =================================
                      SYSTEM COMPLETION EVALUATION
                  ================================= */}

                  {session.completionReason && (
                    <div className="rounded-lg border border-slate-800 bg-slate-800/40 p-4">
                      <p className="text-xs font-medium text-slate-400">System review reason</p>
                      <p className="mt-2 wrap-break-word text-sm text-slate-200">
                        {session.completionReason}
                      </p>
                    </div>
                  )}

                  {/* =================================
                      SUBMITTED TEACHER REQUEST
                  ================================= */}

                  {hasReleaseRequest && (
                    <div className="space-y-3 rounded-lg border border-blue-500/20 bg-blue-500/5 p-4">
                      <div>
                        <p className="text-xs font-medium text-slate-400">Submitted explanation</p>
                        <p className="mt-2 whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-slate-200">
                          {session.earningsReleaseRequestReason || "Explanation unavailable"}
                        </p>
                      </div>

                      {session.earningsReleaseRequestedAt && (
                        <p className="text-xs text-slate-400">
                          Submitted on {formatReviewDate(session.earningsReleaseRequestedAt)}
                        </p>
                      )}

                      {!session.earningsReleasedAt &&
                        session.completionStatus === "review_required" && (
                          <p className="text-sm leading-relaxed text-blue-300">
                            Your request is awaiting administrative review. Earnings remain pending
                            until the review is resolved.
                          </p>
                        )}
                    </div>
                  )}

                  {/* =================================
                      ADMINISTRATIVE DECISION
                  ================================= */}

                  {(isSettlementRejected || isSettlementApproved) && (
                    <div
                      className={`space-y-4 rounded-lg border p-5 ${
                        isSettlementRejected
                          ? "border-red-500/20 bg-red-500/5"
                          : "border-emerald-500/20 bg-emerald-500/5"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {isSettlementRejected ? (
                          <XCircle size={22} className="shrink-0 text-red-400" />
                        ) : (
                          <CheckCircle size={22} className="shrink-0 text-emerald-400" />
                        )}

                        <h3
                          className={`font-semibold ${
                            isSettlementRejected ? "text-red-400" : "text-emerald-400"
                          }`}
                        >
                          {isSettlementRejected ? "Settlement Rejected" : "Settlement Approved"}
                        </h3>
                      </div>

                      {/* REVIEW DATE */}
                      {session.completionReviewedAt && (
                        <div>
                          <p className="text-xs text-slate-400">Reviewed on</p>
                          <p className="mt-1 text-sm text-slate-200">
                            {formatReviewDate(session.completionReviewedAt)}
                          </p>
                        </div>
                      )}

                      {/* DECISION REASON */}
                      <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
                        <p className="text-xs font-medium text-slate-400">
                          Administrator&apos;s decision reason
                        </p>
                        <p className="mt-2 whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-slate-200">
                          {session.completionReviewReason ||
                            "No administrative explanation recorded."}
                        </p>
                      </div>

                      {/* DECISION OUTCOME */}
                      {isSettlementRejected ? (
                        <p className="text-sm leading-relaxed text-red-300">
                          Your earnings settlement has been rejected. Pending earnings will not be
                          released. Applicable learner refunds have been initiated.
                        </p>
                      ) : (
                        <p className="text-sm leading-relaxed text-emerald-300">
                          Your earnings release request has been approved and eligible earnings have
                          been released into your available wallet balance.
                        </p>
                      )}

                      {/* FINANCE NAVIGATION */}
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={handleViewFinance}
                        disabled={isMutating || isModalOpen}
                      >
                        View Financial Dashboard
                      </Button>
                    </div>
                  )}

                  {/* =================================
                      REQUEST EARNINGS RELEASE
                  ================================= */}

                  {canRequestEarningsRelease && (
                    <div className="space-y-4">
                      <p className="text-sm leading-relaxed text-slate-400">
                        Your session requires administrative review. Submit an explanation for why
                        you were unable to complete or verify the required teaching duration.
                      </p>

                      <Button
                        type="button"
                        variant="primary"
                        onClick={handleOpenReleaseRequestModal}
                        disabled={isMutating || isModalOpen}
                      >
                        <Send size={16} />
                        Request Earnings Release
                      </Button>
                    </div>
                  )}

                  {/* =================================
                      NO CONFIRMED BOOKINGS
                  ================================= */}

                  {!hasReleaseRequest &&
                    session.completionStatus === "review_required" &&
                    session.confirmedSeats === 0 && (
                      <p className="text-sm text-slate-400">
                        There are no confirmed bookings for which earnings release can be requested.
                      </p>
                    )}
                </section>
              )}

            {/* ====================================
                GENERAL SESSION INFORMATION
            ==================================== */}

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
                onClick={() => void handleExecuteAction()}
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

      {/* ============================================
          EARNINGS RELEASE REQUEST MODAL
      ============================================ */}

      {showReleaseRequestModal && session && (
        <EarningsReleaseRequestModal
          session={session}
          isSubmitting={isRequestingRelease}
          error={releaseRequestError}
          onClose={handleCloseReleaseRequestModal}
          onConfirm={handleRequestEarningsRelease}
        />
      )}
    </TeacherLayout>
  );
}
