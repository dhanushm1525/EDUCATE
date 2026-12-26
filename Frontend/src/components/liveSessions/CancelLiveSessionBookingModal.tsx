import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { AlertTriangle, Wallet, X } from "lucide-react";

import { formatMoney } from "../../utils/finance";

// ============================================
// COMPONENT PROPS
// ============================================

interface CancelLiveSessionBookingModalProps {
  sessionTitle: string;
  amount: number;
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
// CANCELLATION MODAL
// ============================================

export default function CancelLiveSessionBookingModal({
  sessionTitle,
  amount,
  isCancelling,
  error,
  onClose,
  onConfirm,
}: CancelLiveSessionBookingModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");

  const normalizedReason = reason.trim();
  const isValidReason = normalizedReason.length > 0 && normalizedReason.length <= MAX_REASON_LENGTH;

  // ============================================
  // OPEN MODAL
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
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  // ============================================
  // SUBMIT CANCELLATION
  // ============================================

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    if (isCancelling || !isValidReason) {
      return;
    }

    await onConfirm(normalizedReason);
  }

  // ============================================
  // MODAL UI
  // ============================================

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cancel-booking-title"
      className="fixed inset-0 m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl bg-white p-0 shadow-xl backdrop:bg-black/50"
      onCancel={(event) => {
        event.preventDefault();

        if (!isCancelling) {
          onClose();
        }
      }}
    >
      <form onSubmit={handleSubmit}>
        {/* HEADER */}
        <div className="flex items-start gap-3 border-b border-slate-200 p-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50">
            <AlertTriangle size={23} className="text-red-600" />
          </div>

          <div className="min-w-0 flex-1">
            <h2 id="cancel-booking-title" className="text-lg font-bold text-slate-900">
              Cancel Booking
            </h2>

            <p className="mt-1 break-words text-sm text-slate-500">{sessionTitle}</p>
          </div>

          <button
            type="button"
            aria-label="Close cancellation dialog"
            disabled={isCancelling}
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        {/* CONTENT */}
        <div className="space-y-5 p-5">
          {/* CANCELLATION POLICY */}
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-semibold text-amber-800">Before you cancel</p>

            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-700">
              <li>Your confirmed seat will be released.</li>
              <li>You will lose access to this booking.</li>
              <li>Cancellation is allowed at least 24 hours before the scheduled start.</li>
              <li>Your eligible refund will be credited to your EDUCATE wallet.</li>
            </ul>
          </div>

          {/* WALLET REFUND AMOUNT */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100">
                <Wallet size={23} className="text-emerald-600" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-emerald-700">Refund amount</p>
                <p className="mt-1 break-words text-2xl font-bold text-emerald-900">
                  {formatMoney(amount)}
                </p>
                <p className="mt-2 text-xs font-semibold text-emerald-800">
                  Destination: EDUCATE Wallet
                </p>
              </div>
            </div>

            <div className="mt-3 border-t border-emerald-200 pt-3">
              <p className="text-xs leading-relaxed text-emerald-800">
                Your refund will be credited after successful cancellation and refund processing.
                Wallet refund funds cannot be withdrawn.
              </p>
            </div>
          </div>

          {/* CANCELLATION REASON */}
          <div>
            <label
              htmlFor="booking-cancellation-reason"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Cancellation reason
            </label>

            <textarea
              id="booking-cancellation-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              disabled={isCancelling}
              maxLength={MAX_REASON_LENGTH}
              required
              rows={4}
              placeholder="Enter your reason for cancelling this booking"
              className="w-full resize-none rounded-xl border border-slate-300 p-3 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"
            />

            <p className="mt-1 text-right text-xs text-slate-500">
              {reason.length}/{MAX_REASON_LENGTH}
            </p>
          </div>

          {/* API ERROR */}
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 p-5">
          <button
            type="button"
            disabled={isCancelling}
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Keep Booking
          </button>

          <button
            type="submit"
            disabled={isCancelling || !isValidReason}
            className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isCancelling ? "Cancelling..." : "Confirm Cancellation"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
