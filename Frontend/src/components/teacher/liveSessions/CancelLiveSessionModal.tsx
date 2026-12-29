import { useState, type FormEvent } from "react";
import { AlertTriangle, XCircle, Wallet } from "lucide-react";

import { Modal } from "../../common/ui/Modal";
import { Button } from "../../common/ui/Button";
import { Textarea } from "../../common/ui/Textarea";
import type { LiveSession } from "../../../types/liveSession";

// ============================================
// COMPONENT PROPS
// ============================================

interface CancelLiveSessionModalProps {
  session: LiveSession;
  isCancelling: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}

// ============================================
// CONSTANTS
// ============================================

const MAX_REASON_LENGTH = 500;

// ============================================
// CANCEL LIVE SESSION MODAL
// ============================================

export default function CancelLiveSessionModal({
  session,
  isCancelling,
  error,
  onClose,
  onConfirm,
}: CancelLiveSessionModalProps) {
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);

  // ============================================
  // CLOSE MODAL
  // ============================================

  const handleClose = (): void => {
    if (isCancelling) {
      return;
    }

    onClose();
  };

  // ============================================
  // VALIDATE AND CONFIRM
  // ============================================

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();

    if (isCancelling) {
      return;
    }

    const cancellationReason = reason.trim();

    if (!cancellationReason) {
      setReasonError("Cancellation reason is required.");
      return;
    }

    if (cancellationReason.length > MAX_REASON_LENGTH) {
      setReasonError("Cancellation reason cannot exceed 500 characters.");
      return;
    }

    setReasonError(null);
    void onConfirm(cancellationReason);
  };

  // ============================================
  // MODAL CONTENT
  // ============================================

  return (
    <Modal
      open={true}
      onClose={handleClose}
      title="Cancel Live Session"
      description="Review the consequences before cancelling."
      width="lg"
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        {/* SESSION INFORMATION */}
        <div className="rounded-lg border border-slate-800 bg-slate-800/40 p-4">
          <h3 className="font-semibold text-white">{session.title}</h3>

          <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-400">
            <span>{session.maxParticipants} total seats</span>
            <span>{session.confirmedSeats} confirmed</span>
            <span>{session.reservedSeats} reserved</span>
          </div>
        </div>

        {/* CANCELLATION WARNING */}
        <div className="flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-500/5 p-4">
          <AlertTriangle size={22} className="mt-0.5 shrink-0 text-red-400" />

          <div className="space-y-2">
            <p className="font-medium text-red-400">This action cannot be undone.</p>
            <p className="text-sm leading-relaxed text-slate-300">
              Learners will no longer be able to book this session.
            </p>

            {session.status === "live" && (
              <p className="text-sm leading-relaxed text-slate-300">
                The active classroom will also be closed and participants will be notified.
              </p>
            )}
          </div>
        </div>

        {/* LEARNER WALLET REFUND INFORMATION */}
        {session.confirmedSeats > 0 && (
          <div className="flex items-start gap-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4">
            <div className="rounded-lg bg-emerald-500/10 p-2">
              <Wallet size={22} className="text-emerald-400" />
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <p className="font-semibold text-emerald-400">Learner wallet refunds</p>
              <p className="text-sm leading-relaxed text-slate-300">
                Full refunds will be initiated for all eligible confirmed paid bookings.
              </p>

              <ul className="list-disc space-y-2 pl-4 text-sm leading-relaxed text-slate-300">
                <li>Refunds will be credited to each learner&apos;s EDUCATE wallet.</li>
                <li>Associated pending teacher earnings will be reversed.</li>
                <li>Applicable platform commission will be reversed.</li>
              </ul>

              <p className="text-xs leading-relaxed text-slate-400">
                Refunds that cannot be completed immediately may require further processing or
                follow-up.
              </p>
            </div>
          </div>
        )}

        {/* CANCELLATION REASON */}
        <div>
          <Textarea
            id="live-session-cancellation-reason"
            label="Cancellation Reason *"
            placeholder="Explain why you are cancelling this session..."
            rows={4}
            maxLength={MAX_REASON_LENGTH}
            value={reason}
            disabled={isCancelling}
            error={reasonError ?? undefined}
            required
            onChange={(event) => {
              setReason(event.target.value);
              setReasonError(null);
            }}
          />

          <p className="mt-2 text-right text-xs text-slate-500">
            {reason.length} / {MAX_REASON_LENGTH}
          </p>
        </div>

        {/* API ERROR */}
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
          >
            <p>{error}</p>
            <p className="mt-2 text-xs">
              If the outcome is uncertain, close this dialog and refresh the session before
              retrying.
            </p>
          </div>
        )}

        {/* ACTIONS */}
        <div className="flex flex-wrap justify-end gap-3 border-t border-slate-800 pt-5">
          <Button type="button" variant="secondary" onClick={handleClose} disabled={isCancelling}>
            Go Back
          </Button>

          <Button type="submit" variant="danger" loading={isCancelling}>
            {!isCancelling && <XCircle size={16} />}
            {isCancelling ? "Cancelling..." : "Confirm Cancellation"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
