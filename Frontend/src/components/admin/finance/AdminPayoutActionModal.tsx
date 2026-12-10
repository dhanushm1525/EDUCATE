import { useId, useState } from "react";

import type { FormEvent } from "react";

import { X, AlertCircle, Loader2, Info } from "lucide-react";

import { useAdminPayoutAction } from "../../../hooks/useAdminPayoutAction";

import type { AdminPayoutAction } from "../../../hooks/useAdminPayoutAction";

import type { PayoutRequest } from "../../../types/finance";

import { formatMoney } from "../../../utils/finance";

import { useToastStore } from "../../../store/toastStore";

interface AdminPayoutActionModalProps {
  payout: PayoutRequest;

  action: AdminPayoutAction;

  onClose: () => void;

  onSuccess: () => void;
}

const ACTION_CONFIG = {
  approve: {
    title: "Approve withdrawal",

    description: "The withdrawal will be approved. Funds will remain reserved until settlement.",

    buttonLabel: "Confirm approval",

    successMessage: "Withdrawal approved successfully.",

    buttonClass: "bg-emerald-600 hover:bg-emerald-700",
  },

  reject: {
    title: "Reject withdrawal",

    description: "The reserved amount will be returned to the teacher's available balance.",

    buttonLabel: "Confirm rejection",

    successMessage: "Withdrawal rejected successfully.",

    buttonClass: "bg-red-600 hover:bg-red-700",
  },

  settle: {
    title: "Settle withdrawal",

    description:
      "Only settle this request after the external payment has been completed. This action records the transfer; it does not send money.",

    buttonLabel: "Mark as paid",

    successMessage: "Withdrawal settled successfully.",

    buttonClass: "bg-blue-600 hover:bg-blue-700",
  },
};

export default function AdminPayoutActionModal({
  payout,
  action,
  onClose,
  onSuccess,
}: AdminPayoutActionModalProps) {
  const titleId = useId();

  const detailsId = useId();

  const [details, setDetails] = useState("");

  const [transferConfirmed, setTransferConfirmed] = useState(false);

  const { execute, isSubmitting, errorMessage } = useAdminPayoutAction();

  const config = ACTION_CONFIG[action];

  const canSubmit =
    !isSubmitting &&
    (action === "approve" ||
      (action === "reject" && details.trim().length > 0 && details.trim().length <= 500) ||
      (action === "settle" &&
        details.trim().length > 0 &&
        details.trim().length <= 200 &&
        transferConfirmed));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!canSubmit) {
      return;
    }

    const result = await execute(payout.payoutId, action, details);

    if (!result) {
      return;
    }

    useToastStore.getState().addToast(
      result.alreadyCompleted
        ? "This payout operation was already completed."
        : config.successMessage,

      "success",
    );

    onSuccess();

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-xl"
      >
        {/* HEADER */}

        <div className="flex items-center justify-between border-b border-gray-100 p-6">
          <h2 id={titleId} className="text-xl font-bold text-gray-900">
            {config.title}
          </h2>

          <button
            type="button"
            aria-label="Close payout dialog"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {/* PAYOUT DETAILS */}

          <div className="space-y-3 rounded-xl bg-gray-50 p-4">
            <div className="flex justify-between gap-3">
              <span className="text-sm text-gray-500">Withdrawal amount</span>

              <span className="text-xl font-bold text-gray-900">{formatMoney(payout.amount)}</span>
            </div>

            <div>
              <p className="text-xs text-gray-500">Teacher ID</p>

              <p className="mt-1 break-all text-sm font-medium text-gray-700">{payout.teacherId}</p>
            </div>

            <div>
              <p className="text-xs text-gray-500">Payout ID</p>

              <p className="mt-1 break-all text-sm font-medium text-gray-700">{payout.payoutId}</p>
            </div>
          </div>

          {/* ACTION INFORMATION */}

          <div className="flex items-start gap-3 rounded-lg bg-blue-50 p-4">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />

            <p className="text-sm leading-relaxed text-blue-800">{config.description}</p>
          </div>

          {/* REJECTION REASON */}

          {action === "reject" && (
            <div>
              <label htmlFor={detailsId} className="mb-2 block text-sm font-medium text-gray-700">
                Rejection reason
              </label>

              <textarea
                id={detailsId}
                rows={4}
                required
                maxLength={500}
                disabled={isSubmitting}
                value={details}
                onChange={(event) => setDetails(event.target.value)}
                placeholder="Explain why this withdrawal was rejected..."
                className="w-full resize-y rounded-lg border border-gray-200 p-3 text-sm outline-none focus:border-blue-500"
              />

              <p className="mt-1 text-right text-xs text-gray-400">{details.length}/500</p>
            </div>
          )}

          {/* SETTLEMENT REFERENCE */}

          {action === "settle" && (
            <>
              <div>
                <label htmlFor={detailsId} className="mb-2 block text-sm font-medium text-gray-700">
                  Transfer reference / UTR
                </label>

                <input
                  id={detailsId}
                  type="text"
                  required
                  maxLength={200}
                  disabled={isSubmitting}
                  value={details}
                  onChange={(event) => setDetails(event.target.value)}
                  placeholder="Enter completed transfer reference"
                  className="w-full rounded-lg border border-gray-200 px-3 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <label className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
                <input
                  type="checkbox"
                  required
                  checked={transferConfirmed}
                  disabled={isSubmitting}
                  onChange={(event) => setTransferConfirmed(event.target.checked)}
                  className="mt-1 h-4 w-4 shrink-0"
                />

                <span className="text-sm text-amber-800">
                  I confirm that the external payment has been completed for the correct teacher and
                  amount.
                </span>
              </label>
            </>
          )}

          {/* ERROR MESSAGE */}

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              <AlertCircle className="h-5 w-5 shrink-0" />

              <p>{errorMessage}</p>
            </div>
          )}

          {/* ACTION BUTTONS */}

          <div className="flex gap-3">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="flex-1 rounded-lg border border-gray-200 px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={!canSubmit}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${config.buttonClass}`}
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}

              {isSubmitting ? "Processing..." : config.buttonLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
