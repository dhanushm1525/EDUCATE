import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { AlertCircle, ShieldCheck, FileCheck, X } from "lucide-react";

import { Button } from "../../common/ui/Button";
import { adminLiveSessionSettlementService } from "../../../services/adminLiveSessionSettlement.service";
import { useToastStore } from "../../../store/toastStore";
import { getApiErrorMessage } from "../../../utils/apiError";
import { formatMoney, formatFinanceDate } from "../../../utils/finance";
import type { LiveSession } from "../../../types/liveSession";
import type { AdminLiveSessionSettlementApprovalResult } from "../../../types/adminLiveSessionSettlement";

// ============================================
// COMPONENT PROPS
// ============================================

interface AdminSettlementApprovalModalProps {
  session: LiveSession;
  onClose: () => void;
  onSuccess: (result: AdminLiveSessionSettlementApprovalResult) => void;
}

const MAX_APPROVAL_REASON_LENGTH = 1000;

// ============================================
// RELEASE REQUEST VALIDATION
// ============================================

function hasValidReleaseRequest(session: LiveSession): boolean {
  const requestReason = session.earningsReleaseRequestReason?.trim();

  if (
    !requestReason ||
    requestReason.length < 10 ||
    requestReason.length > 1000 ||
    !session.earningsReleaseRequestedAt ||
    !session.endedAt
  ) {
    return false;
  }

  const requestedAt = new Date(session.earningsReleaseRequestedAt).getTime();
  const endedAt = new Date(session.endedAt).getTime();

  return (
    Number.isFinite(requestedAt) &&
    Number.isFinite(endedAt) &&
    requestedAt >= endedAt &&
    requestedAt <= Date.now()
  );
}

// ============================================
// ADMIN SETTLEMENT APPROVAL MODAL
// ============================================

export default function AdminSettlementApprovalModal({
  session,
  onClose,
  onSuccess,
}: AdminSettlementApprovalModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const submittingRef = useRef(false);

  const titleId = useId();
  const reasonId = useId();

  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // ============================================
  // OPEN ACCESSIBLE NATIVE DIALOG
  // ============================================

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (!dialog.open) {
      dialog.showModal();
    }

    return () => {
      dialog.close();
    };
  }, []);

  // ============================================
  // VALIDATE RELEASE REQUEST
  // ============================================

  const hasRequest = hasValidReleaseRequest(session);

  // ============================================
  // VALIDATE APPROVAL ELIGIBILITY
  // ============================================

  const isEligible =
    session.status === "completed" &&
    session.completionStatus === "review_required" &&
    !session.earningsReleasedAt &&
    session.reservedSeats === 0 &&
    hasRequest;

  const normalizedReason = reason.trim();

  const canSubmit =
    isEligible &&
    !isSubmitting &&
    confirmed &&
    normalizedReason.length > 0 &&
    normalizedReason.length <= MAX_APPROVAL_REASON_LENGTH;

  // ============================================
  // CLOSE DIALOG
  // ============================================

  const handleClose = (): void => {
    if (submittingRef.current) {
      return;
    }

    onClose();
  };

  // ============================================
  // SUBMIT SETTLEMENT APPROVAL
  // ============================================

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();

    if (!canSubmit || submittingRef.current) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);

    let result: AdminLiveSessionSettlementApprovalResult;

    try {
      result = await adminLiveSessionSettlementService.approveSettlement(session.liveSessionId, {
        reason: normalizedReason,
        expectedUpdatedAt: session.updatedAt,
      });
    } catch (error: unknown) {
      setErrorMessage(getApiErrorMessage(error));
      return;
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }

    // ============================================
    // SUCCESS FEEDBACK
    // ============================================

    useToastStore
      .getState()
      .addToast(
        result.outcome === "already_approved"
          ? "This settlement has already been approved."
          : `Settlement approved. ${formatMoney(
              result.releasedAmount,
            )} released to the teacher's wallet.`,
        "success",
      );

    onSuccess(result);
    onClose();
  };

  // ============================================
  // RENDER
  // ============================================

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      className="fixed inset-0 m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 text-white shadow-2xl backdrop:bg-black/70"
    >
      {/* HEADER */}
      <div className="flex items-center justify-between border-b border-slate-800 p-5">
        <div className="flex items-center gap-3">
          <ShieldCheck size={24} className="text-emerald-400" />
          <h2 id={titleId} className="text-xl font-semibold">
            Approve settlement
          </h2>
        </div>

        <button
          type="button"
          aria-label="Close approval dialog"
          disabled={isSubmitting}
          onClick={handleClose}
          className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-40"
        >
          <X size={20} />
        </button>
      </div>

      {/* APPROVAL FORM */}
      <form onSubmit={(event) => void handleSubmit(event)} className="space-y-5 p-5">
        {/* ========================================
            SESSION INFORMATION
        ======================================== */}

        <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950 p-4">
          <div>
            <p className="text-xs text-slate-400">Live session</p>
            <p className="mt-1 wrap-break-word font-semibold">{session.title}</p>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-slate-400">Confirmed bookings</span>
            <span className="font-medium">{session.confirmedSeats}</span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-slate-400">Outstanding reservations</span>
            <span
              className={
                session.reservedSeats > 0
                  ? "font-medium text-amber-400"
                  : "font-medium text-slate-200"
              }
            >
              {session.reservedSeats}
            </span>
          </div>

          <div className="border-t border-slate-800 pt-3">
            <p className="text-xs text-slate-400">Original review reason</p>
            <p className="mt-1 wrap-break-word text-sm leading-relaxed text-amber-300">
              {session.completionReason || "Reason not recorded"}
            </p>
          </div>
        </div>

        {/* ========================================
            TEACHER RELEASE REQUEST
        ======================================== */}

        <div className="space-y-4 rounded-xl border border-slate-700 bg-slate-950 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <FileCheck size={18} className="text-indigo-400" />
              Teacher release request
            </h3>

            {hasRequest ? (
              <span className="rounded-full bg-blue-500/10 px-2.5 py-1 text-xs font-medium text-blue-400">
                Submitted
              </span>
            ) : (
              <span className="rounded-full bg-red-500/10 px-2.5 py-1 text-xs font-medium text-red-400">
                Unavailable or invalid
              </span>
            )}
          </div>

          {session.earningsReleaseRequestReason ? (
            <>
              <div>
                <p className="text-xs text-slate-400">Submitted at</p>
                <p className="mt-1 text-sm font-medium text-slate-200">
                  {formatFinanceDate(session.earningsReleaseRequestedAt)}
                </p>
              </div>

              <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
                <p className="text-xs font-medium text-slate-400">Teacher&apos;s explanation</p>
                <p className="mt-2 whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-slate-200">
                  {session.earningsReleaseRequestReason}
                </p>
              </div>
            </>
          ) : (
            <p className="text-sm leading-relaxed text-amber-300">
              The teacher has not provided an explanation for the incomplete session.
            </p>
          )}

          {!hasRequest && (
            <p
              role="alert"
              className="rounded-lg bg-red-500/10 p-3 text-xs leading-relaxed text-red-300"
            >
              Manual earnings approval requires a valid release request from the teacher.
            </p>
          )}
        </div>

        {/* ========================================
            FINANCIAL WARNING
        ======================================== */}

        <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4">
          <AlertCircle size={20} className="mt-0.5 shrink-0 text-amber-400" />

          <div className="space-y-2">
            <p className="text-sm font-medium text-amber-300">Earnings release confirmation</p>
            <p className="text-sm leading-relaxed text-amber-200">
              Approval releases all eligible pending earnings for this session into the
              teacher&apos;s available wallet balance.
            </p>
            <p className="text-xs leading-relaxed text-slate-400">
              This overrides the automatic attendance decision but does not bypass backend financial
              validation.
            </p>
          </div>
        </div>

        {/* ========================================
            ADMIN APPROVAL REASON
        ======================================== */}

        <div>
          <label htmlFor={reasonId} className="mb-2 block text-sm font-medium text-slate-200">
            Approval reason *
          </label>

          <textarea
            id={reasonId}
            rows={4}
            required
            maxLength={MAX_APPROVAL_REASON_LENGTH}
            disabled={isSubmitting || !isEligible}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setErrorMessage(null);
            }}
            placeholder="Explain why you are approving the teacher's earnings release request..."
            className="w-full resize-y rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm text-white outline-none focus:border-indigo-500 disabled:opacity-50"
          />

          <p className="mt-1 text-right text-xs text-slate-500">
            {reason.length}/{MAX_APPROVAL_REASON_LENGTH}
          </p>
        </div>

        {/* ========================================
            ADMIN CONFIRMATION
        ======================================== */}

        <label className="flex items-start gap-3 rounded-xl border border-slate-700 p-4">
          <input
            type="checkbox"
            required
            checked={confirmed}
            disabled={isSubmitting || !isEligible}
            onChange={(event) => setConfirmed(event.target.checked)}
            className="mt-1 h-4 w-4 shrink-0 accent-indigo-500"
          />

          <span className="text-sm leading-relaxed text-slate-300">
            I confirm that I have reviewed the teacher&apos;s explanation, session attendance and
            relevant financial records, and I authorize the release of all eligible teacher
            earnings.
          </span>
        </label>

        {/* ========================================
            ELIGIBILITY MESSAGE
        ======================================== */}

        {!isEligible && (
          <p role="alert" className="rounded-lg bg-amber-500/10 p-3 text-sm text-amber-300">
            {!hasRequest
              ? "Settlement approval is blocked because a valid teacher release request is unavailable."
              : "This session is not currently eligible for approval. Refresh the review details before continuing."}
          </p>
        )}

        {/* ========================================
            API ERROR
        ======================================== */}

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300"
          >
            <AlertCircle size={18} className="shrink-0" />

            <div className="space-y-2">
              <p>{errorMessage}</p>
              <p className="text-xs text-red-200">
                If the result is uncertain, close this dialog and refresh the review details before
                retrying.
              </p>
            </div>
          </div>
        )}

        {/* ========================================
            ACTION BUTTONS
        ======================================== */}

        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant="secondary"
            disabled={isSubmitting}
            onClick={handleClose}
            className="flex-1"
          >
            Cancel
          </Button>

          <Button
            type="submit"
            disabled={!canSubmit}
            loading={isSubmitting}
            className="flex-1 bg-emerald-600! hover:bg-emerald-700!"
          >
            {isSubmitting ? "Approving..." : "Confirm approval"}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
