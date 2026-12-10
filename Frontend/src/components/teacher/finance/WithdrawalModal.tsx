import { useId, useState } from "react";

import type { FormEvent } from "react";

import { X, Wallet, Loader2, AlertCircle, Info } from "lucide-react";

import { usePayoutRequest } from "../../../hooks/usePayoutRequest";

import { formatMoney, rupeesToPaise } from "../../../utils/finance";

import { useToastStore } from "../../../store/toastStore";

interface WithdrawalModalProps {
  availableBalance: number;

  onClose: () => void;

  onSuccess: () => void;
}

export default function WithdrawalModal({
  availableBalance,
  onClose,
  onSuccess,
}: WithdrawalModalProps) {
  const amountId = useId();

  const titleId = useId();

  const [showConfirmation, setShowConfirmation] = useState(false);

  const { amount, updateAmount, isSubmitting, errorMessage, hasUnconfirmedRequest, submit } =
    usePayoutRequest();

  const amountInPaise = rupeesToPaise(amount);

  const isValidAmount = amountInPaise !== null && amountInPaise <= availableBalance;

  const canClose = !isSubmitting && !hasUnconfirmedRequest;

  // ============================================
  // SUBMIT
  // ============================================

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!showConfirmation && !hasUnconfirmedRequest) {
      if (isValidAmount) {
        setShowConfirmation(true);
      }

      return;
    }

    const result = await submit(availableBalance);

    if (!result) {
      return;
    }

    useToastStore.getState().addToast(
      result.alreadyCompleted
        ? "Existing withdrawal request recovered."
        : "Withdrawal request submitted successfully.",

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

        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white shadow-xl"
      >
        {/* HEADER */}

        <div className="flex items-center justify-between border-b border-gray-100 p-6">
          <div>
            <h2 id={titleId} className="text-xl font-bold text-gray-900">
              Request withdrawal
            </h2>

            <p className="mt-1 text-sm text-gray-500">Withdraw your available earnings</p>
          </div>

          <button
            type="button"

            aria-label="Close withdrawal dialog"

            disabled={!canClose}

            onClick={onClose}

            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {/* AVAILABLE BALANCE */}

          <div className="flex items-center gap-4 rounded-xl border border-emerald-100 bg-emerald-50 p-4">
            <div className="rounded-lg bg-emerald-100 p-3 text-emerald-600">
              <Wallet className="h-6 w-6" />
            </div>

            <div>
              <p className="text-sm text-emerald-700">Available balance</p>

              <p className="text-2xl font-bold text-emerald-800">{formatMoney(availableBalance)}</p>
            </div>
          </div>

          {/* WITHDRAWAL AMOUNT */}

          <div>
            <label
              htmlFor={amountId}

              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Withdrawal amount
            </label>

            <div className="flex items-center rounded-lg border border-gray-200 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
              <span className="pl-4 text-lg text-gray-500">₹</span>

              <input
                id={amountId}

                type="text"

                inputMode="decimal"

                autoComplete="off"

                placeholder="0.00"

                value={amount}

                disabled={isSubmitting || showConfirmation || hasUnconfirmedRequest}

                onChange={(event) => updateAmount(event.target.value)}

                className="min-w-0 flex-1 bg-transparent px-3 py-3 text-lg outline-none disabled:opacity-60"
              />

              <button
                type="button"

                disabled={isSubmitting || showConfirmation || hasUnconfirmedRequest}

                onClick={() => updateAmount((availableBalance / 100).toFixed(2))}

                className="mr-3 text-xs font-semibold text-blue-600 disabled:opacity-40"
              >
                MAX
              </button>
            </div>

            {amount && !isValidAmount && !hasUnconfirmedRequest && (
              <p className="mt-2 text-xs text-red-600">
                Enter a positive amount within your available balance, with up to two decimal
                places.
              </p>
            )}
          </div>

          {/* BALANCE PREVIEW */}

          {isValidAmount && amountInPaise !== null && !hasUnconfirmedRequest && (
            <div className="space-y-3 rounded-lg bg-gray-50 p-4 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-gray-500">Withdrawal amount</span>

                <span className="font-medium text-gray-900">{formatMoney(amountInPaise)}</span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-gray-500">Additional commission</span>

                <span className="font-medium text-gray-900">₹0.00</span>
              </div>

              <div className="flex justify-between gap-3 border-t border-gray-200 pt-3">
                <span className="text-gray-600">Remaining available balance</span>

                <span className="font-semibold text-gray-900">
                  {formatMoney(availableBalance - amountInPaise)}
                </span>
              </div>
            </div>
          )}

          {/* INFORMATION */}

          <div className="flex items-start gap-3 rounded-lg bg-blue-50 p-4">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />

            <p className="text-xs leading-relaxed text-blue-800">
              Your withdrawal amount will be reserved immediately. An administrator must review and
              settle the request before it is marked as paid.
            </p>
          </div>

          {/* CONFIRMATION */}

          {showConfirmation && !hasUnconfirmedRequest && (
            <p className="text-sm font-medium text-gray-700">
              Confirm that you want to request this withdrawal.
            </p>
          )}

          {/* ERROR */}

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              <AlertCircle className="h-5 w-5 shrink-0" />

              <p>{errorMessage}</p>
            </div>
          )}

          {/* UNCONFIRMED REQUEST */}

          {hasUnconfirmedRequest && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              The withdrawal result could not be confirmed. Retry the same request to avoid
              reserving money twice.
            </div>
          )}

          {/* ACTIONS */}

          <div className="flex gap-3">
            <button
              type="button"

              disabled={!canClose}

              onClick={() => {
                if (showConfirmation) {
                  setShowConfirmation(false);
                } else {
                  onClose();
                }
              }}

              className="flex-1 rounded-lg border border-gray-200 px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
            >
              {showConfirmation ? "Back" : "Cancel"}
            </button>

            <button
              type="submit"

              disabled={isSubmitting || (!isValidAmount && !hasUnconfirmedRequest)}

              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}

              {isSubmitting
                ? "Submitting..."
                : hasUnconfirmedRequest
                  ? "Retry request"
                  : showConfirmation
                    ? "Confirm withdrawal"
                    : "Continue"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
