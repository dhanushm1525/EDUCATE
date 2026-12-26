import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { AlertTriangle, XCircle, X, Wallet } from "lucide-react";

import { Button } from "../../common/ui/Button";
import { adminLiveSessionSettlementService } from "../../../services/adminLiveSessionSettlement.service";
import { useToastStore } from "../../../store/toastStore";
import { getApiErrorMessage } from "../../../utils/apiError";
import { formatFinanceDate, formatMoney } from "../../../utils/finance";
import type { LiveSession } from "../../../types/liveSession";
import type { AdminLiveSessionSettlementRejectionResult } from "../../../types/adminLiveSessionSettlement";

// ============================================
// COMPONENT PROPS
// ============================================

interface AdminSettlementRejectionModalProps {
  session: LiveSession;
  onClose: () => void;
  onSuccess: (result: AdminLiveSessionSettlementRejectionResult) => void;
}

const MAX_REASON_LENGTH = 500;

// ============================================
// ADMIN SETTLEMENT REJECTION MODAL
// ============================================

export default function AdminSettlementRejectionModal({
  session,
  onClose,
  onSuccess,
}: AdminSettlementRejectionModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const submittingRef = useRef(false);

  const titleId = useId();
  const reasonId = useId();

  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // ============================================
  // OPEN NATIVE DIALOG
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
  // CHECK REJECTION ELIGIBILITY
  // ============================================

  const isEligible =
    session.status === "completed" &&
    session.completionStatus === "review_required" &&
    !session.earningsReleasedAt &&
    !session.completionValidatedAt &&
    session.reservedSeats === 0;

  const normalizedReason = reason.trim();

  const canSubmit =
    isEligible &&
    !isSubmitting &&
    confirmed &&
    normalizedReason.length > 0 &&
    normalizedReason.length <= MAX_REASON_LENGTH;

  // ============================================
  // CLOSE MODAL
  // ============================================

  const handleClose = (): void => {
    if (submittingRef.current) {
      return;
    }

    onClose();
  };

  // ============================================
  // SUBMIT SETTLEMENT REJECTION
  // ============================================

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();

    if (!canSubmit || submittingRef.current) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);

    let result: AdminLiveSessionSettlementRejectionResult;

    try {
      result = await adminLiveSessionSettlementService.rejectSettlement(session.liveSessionId, {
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
    // EVALUATE REFUND OUTCOMES
    // ============================================

    const unresolvedRefundCount =
      result.refunds.processing + result.refunds.failed + result.refunds.followUpRequired;

    // ============================================
    // SHOW RESULT
    // ============================================

    const addToast = useToastStore.getState().addToast;

    if (unresolvedRefundCount > 0) {
      addToast(
        `Settlement rejected. ${result.refunds.processed} refund(s) processed and ${unresolvedRefundCount} require further processing or follow-up.`,
        "info",
      );
    } else if (result.refunds.total === 0) {
      addToast("Settlement rejected. No confirmed bookings require refunds.", "success");
    } else {
      addToast(
        `Settlement rejected. ${formatMoney(
          result.refundRequestedAmount,
        )} in refunds processed successfully.`,
        "success",
      );
    }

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
          <XCircle size={24} className="shrink-0 text-red-400" />
          <h2 id={titleId} className="text-xl font-semibold">
            Reject settlement
          </h2>
        </div>

        <button
          type="button"
          aria-label="Close rejection dialog"
          disabled={isSubmitting}
          onClick={handleClose}
          className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-40"
        >
          <X size={20} />
        </button>
      </div>

      {/* REJECTION FORM */}
      <form onSubmit={(event) => void handleSubmit(event)} className="space-y-5 p-5">
        {/* SESSION INFORMATION */}
        <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-950 p-4">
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
            <p className="text-xs text-slate-400">Original completion evaluation</p>
            <p className="mt-2 wrap-break-word text-sm leading-relaxed text-amber-300">
              {session.completionReason || "Reason not recorded"}
            </p>
          </div>
        </div>

        {/* TEACHER RELEASE REQUEST */}
        <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950 p-4">
          <h3 className="text-sm font-semibold">Teacher release request</h3>

          {session.earningsReleaseRequestReason ? (
            <>
              <p className="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-slate-300">
                {session.earningsReleaseRequestReason}
              </p>

              {session.earningsReleaseRequestedAt && (
                <p className="text-xs text-slate-500">
                  Submitted: {formatFinanceDate(session.earningsReleaseRequestedAt)}
                </p>
              )}
            </>
          ) : (
            <p className="text-sm text-amber-300">
              The teacher has not submitted an earnings release request.
            </p>
          )}
        </div>

        {/* REJECTION WARNING */}
        <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4">
          <AlertTriangle size={22} className="mt-0.5 shrink-0 text-red-400" />

          <div className="space-y-3">
            <p className="text-sm font-semibold text-red-300">
              This is a final settlement decision.
            </p>
            <p className="text-sm leading-relaxed text-slate-200">
              Rejecting this settlement prevents the release of pending teacher earnings for this
              session.
            </p>
            <p className="text-xs leading-relaxed text-red-200">
              This action cannot be undone through the normal settlement approval process.
            </p>
          </div>
        </div>

        {/* LEARNER WALLET REFUND INFORMATION */}
        {session.confirmedSeats > 0 && (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
            <div className="rounded-lg bg-emerald-500/10 p-2">
              <Wallet size={22} className="text-emerald-400" />
            </div>

            <div className="min-w-0 flex-1 space-y-3">
              <h3 className="text-sm font-semibold text-emerald-400">Learner wallet refunds</h3>
              <p className="text-sm leading-relaxed text-slate-300">
                Full refunds will be initiated for all eligible confirmed paid bookings.
              </p>

              <div className="flex items-center justify-between gap-3 rounded-lg bg-slate-950/60 p-3">
                <span className="text-sm text-slate-400">Confirmed bookings</span>
                <span className="font-semibold text-emerald-400">{session.confirmedSeats}</span>
              </div>

              <ul className="list-disc space-y-2 pl-4 text-sm leading-relaxed text-slate-300">
                <li>Refunds will be credited to each learner&apos;s EDUCATE wallet.</li>
                <li>Associated pending teacher earnings will be reversed.</li>
                <li>Applicable platform commission will be reversed.</li>
                <li>Each eligible booking will have its own refund record.</li>
              </ul>

              <p className="text-xs leading-relaxed text-slate-400">
                Unresolved refunds may require additional processing or follow-up.
              </p>
            </div>
          </div>
        )}

        {/* REJECTION REASON */}
        <div>
          <label htmlFor={reasonId} className="mb-2 block text-sm font-medium text-slate-200">
            Rejection reason *
          </label>

          <textarea
            id={reasonId}
            rows={5}
            required
            maxLength={MAX_REASON_LENGTH}
            disabled={isSubmitting || !isEligible}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setErrorMessage(null);
            }}
            placeholder="Explain why the earnings settlement is being rejected..."
            className="w-full resize-y rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm text-white outline-none focus:border-red-500 disabled:opacity-50"
          />

          <p className="mt-1 text-right text-xs text-slate-500">
            {reason.length}/{MAX_REASON_LENGTH}
          </p>
        </div>

        {/* ADMIN CONFIRMATION */}
        <label className="flex items-start gap-3 rounded-xl border border-slate-700 p-4">
          <input
            type="checkbox"
            required
            checked={confirmed}
            disabled={isSubmitting || !isEligible}
            onChange={(event) => setConfirmed(event.target.checked)}
            className="mt-1 h-4 w-4 shrink-0 accent-red-500"
          />

          <span className="text-sm leading-relaxed text-slate-300">
            I confirm that I have reviewed the available session evidence and authorize the
            rejection of teacher earnings and full wallet refunds for all eligible confirmed
            bookings.
          </span>
        </label>

        {/* ELIGIBILITY ERROR */}
        {!isEligible && (
          <p role="alert" className="rounded-lg bg-amber-500/10 p-3 text-sm text-amber-300">
            This session is not currently eligible for rejection. Refresh the review details before
            continuing.
          </p>
        )}

        {/* API ERROR */}
        {errorMessage && (
          <div
            role="alert"
            className="space-y-2 rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300"
          >
            <p>{errorMessage}</p>
            <p className="text-xs text-red-200">
              If the result is uncertain, close this dialog and refresh the review details before
              retrying.
            </p>
          </div>
        )}

        {/* ACTION BUTTONS */}
        <div className="flex flex-wrap gap-3 border-t border-slate-800 pt-5">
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
            variant="danger"
            disabled={!canSubmit}
            loading={isSubmitting}
            className="flex-1"
          >
            {!isSubmitting && <XCircle size={17} />}
            {isSubmitting
              ? "Processing..."
              : session.confirmedSeats > 0
                ? "Reject & Refund to Wallet"
                : "Confirm Rejection"}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
