import { useState, type FormEvent } from "react";

import { AlertTriangle, Send } from "lucide-react";

import { Modal } from "../../common/ui/Modal";

import { Button } from "../../common/ui/Button";

import { Textarea } from "../../common/ui/Textarea";

import type { LiveSession } from "../../../types/liveSession";

// ============================================
// COMPONENT PROPS
// ============================================

interface EarningsReleaseRequestModalProps {
  session: LiveSession;

  isSubmitting: boolean;

  error: string | null;

  onClose: () => void;

  onConfirm: (reason: string) => Promise<void>;
}

const MIN_REASON_LENGTH = 10;

const MAX_REASON_LENGTH = 1000;

// ============================================
// EARNINGS RELEASE REQUEST MODAL
// ============================================

export default function EarningsReleaseRequestModal({
  session,
  isSubmitting,
  error,
  onClose,
  onConfirm,
}: EarningsReleaseRequestModalProps) {
  const [reason, setReason] = useState("");

  const [reasonError, setReasonError] = useState<string | null>(null);

  const normalizedReason = reason.trim();

  const isValidReason =
    normalizedReason.length >= MIN_REASON_LENGTH && normalizedReason.length <= MAX_REASON_LENGTH;

  // ============================================
  // CLOSE MODAL
  // ============================================

  const handleClose = (): void => {
    if (!isSubmitting) {
      onClose();
    }
  };

  // ============================================
  // SUBMIT REQUEST
  // ============================================

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    if (!isValidReason) {
      setReasonError("Reason must contain between 10 and 1000 characters.");

      return;
    }

    setReasonError(null);

    void onConfirm(normalizedReason);
  };

  // ============================================
  // RENDER MODAL
  // ============================================

  return (
    <Modal
      open={true}
      onClose={handleClose}
      title="Request Earnings Release"
      description="Submit an explanation for administrative review."
      width="lg"
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        {/* SESSION INFORMATION */}

        <div className="rounded-lg border border-slate-800 bg-slate-800/40 p-4">
          <h3 className="font-semibold text-white">{session.title}</h3>

          <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-400">
            <span>{session.durationMinutes} minutes scheduled</span>

            <span>{session.confirmedSeats} confirmed bookings</span>
          </div>

          <span className="mt-3 inline-flex rounded-full bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-400">
            Earnings on hold
          </span>
        </div>

        {/* REVIEW INFORMATION */}

        {session.completionReason && (
          <div className="rounded-lg border border-slate-800 bg-slate-800/30 p-4">
            <p className="text-xs font-medium text-slate-400">System review reason</p>

            <p className="mt-2 text-sm leading-relaxed text-slate-200">
              {session.completionReason}
            </p>
          </div>
        )}

        {/* IMPORTANT INFORMATION */}

        <div className="flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-4">
          <AlertTriangle size={21} className="mt-0.5 shrink-0 text-amber-400" />

          <div className="space-y-2">
            <p className="text-sm font-medium text-amber-300">Administrative review required</p>

            <p className="text-sm leading-relaxed text-slate-300">
              Your earnings will remain pending until an administrator reviews your explanation and
              the recorded session attendance.
            </p>

            <p className="text-xs leading-relaxed text-slate-400">
              You can submit this request only once. Please provide an accurate explanation.
              Approval is not guaranteed.
            </p>
          </div>
        </div>

        {/* REQUEST REASON */}

        <div>
          <Textarea
            id="earnings-release-request-reason"
            label="Reason for incomplete session *"
            placeholder="Explain why you could not complete the required session duration..."
            rows={5}
            maxLength={MAX_REASON_LENGTH}
            value={reason}
            disabled={isSubmitting}
            error={reasonError ?? undefined}
            required
            onChange={(event) => {
              setReason(event.target.value);

              setReasonError(null);
            }}
          />

          <div className="mt-2 flex justify-between gap-3 text-xs text-slate-500">
            <span>Minimum {MIN_REASON_LENGTH} characters</span>

            <span>
              {reason.length} / {MAX_REASON_LENGTH}
            </span>
          </div>
        </div>

        {/* API ERROR */}

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
          >
            <p>{error}</p>

            <p className="mt-2 text-xs">
              If the result is uncertain, close this dialog and refresh the session before trying
              again.
            </p>
          </div>
        )}

        {/* ACTIONS */}

        <div className="flex flex-wrap justify-end gap-3 border-t border-slate-800 pt-5">
          <Button type="button" variant="secondary" onClick={handleClose} disabled={isSubmitting}>
            Go Back
          </Button>

          <Button
            type="submit"
            variant="primary"
            loading={isSubmitting}
            disabled={!isValidReason || isSubmitting}
          >
            {!isSubmitting && <Send size={16} />}

            {isSubmitting ? "Submitting..." : "Submit Release Request"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
