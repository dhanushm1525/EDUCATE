import { useState, type FormEvent } from "react";

import { Wallet, ShieldCheck, AlertCircle, LoaderCircle, RefreshCw } from "lucide-react";

import { Modal } from "../../common/ui/Modal";

import {
  STUDENT_WALLET_RECHARGE_AMOUNTS,
  STUDENT_WALLET_RECHARGE_LIMITS,
} from "../../../constants/studentWallet";

import {
  paiseToRupeeInput,
  validateStudentWalletRechargeAmount,
  getValidStudentWalletRechargeAmount,
} from "../../../utils/studentWallet";

import { formatMoney } from "../../../utils/finance";

import type { useStudentWalletRecharge } from "../../../hooks/useStudentWalletRecharge";

// ============================================
// COMPONENT PROPS
// ============================================

interface StudentWalletRechargeModalProps {
  recharge: ReturnType<typeof useStudentWalletRecharge>;

  onClose: () => void;
}

// ============================================
// RECHARGE MODAL
// ============================================

export default function StudentWalletRechargeModal({
  recharge,

  onClose,
}: StudentWalletRechargeModalProps) {
  // ============================================
  // FORM STATE
  // ============================================

  const [amountInput, setAmountInput] = useState("500");

  const [confirmReset, setConfirmReset] = useState(false);

  // ============================================
  // DERIVE CURRENT RECHARGE AMOUNT
  // ============================================

  const displayedAmount =
    recharge.pendingAmount !== null ? paiseToRupeeInput(recharge.pendingAmount) : amountInput;

  const validationError = validateStudentWalletRechargeAmount(displayedAmount);

  const validAmount = getValidStudentWalletRechargeAmount(displayedAmount);

  const amountDisabled = recharge.isBusy || recharge.hasPendingRecharge;

  // ============================================
  // HANDLE MODAL CLOSE
  // ============================================

  const handleClose = (): void => {
    if (!recharge.isBusy) {
      onClose();
    }
  };

  // ============================================
  // HANDLE RECHARGE SUBMISSION
  // ============================================

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();

    if (recharge.isBusy || confirmReset) {
      return;
    }

    if (recharge.hasPendingRecharge) {
      void recharge.retryPendingRecharge();

      return;
    }

    if (validAmount === null) {
      return;
    }

    void recharge.startRecharge(validAmount);
  };

  // ============================================
  // HANDLE NEW RECHARGE REQUEST
  // ============================================

  const handleResetRecharge = (): void => {
    if (recharge.resetPendingRecharge()) {
      setAmountInput(displayedAmount);

      setConfirmReset(false);
    }
  };

  // ============================================
  // RECHARGE BUTTON LABEL
  // ============================================

  const getButtonLabel = (): string => {
    switch (recharge.status) {
      case "creating_order":
        return "Preparing checkout...";

      case "checkout_open":
        return "Checkout in progress...";

      case "verifying":
        return "Verifying payment...";

      default:
        if (recharge.isPaymentSubmitted) {
          return "Check payment status";
        }

        if (recharge.hasPendingRecharge) {
          return "Resume recharge";
        }

        return validAmount !== null
          ? `Proceed to pay ${formatMoney(validAmount)}`
          : "Proceed to pay";
    }
  };

  return (
    <Modal
      open={recharge.status !== "checkout_open" && recharge.status !== "verifying"}
      onClose={handleClose}
      title="Add money to wallet"
      description="Recharge your EDUCATE learning balance."
      width="md"
      closeDisabled={recharge.isBusy}
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        {/* PENDING RECHARGE MESSAGE */}

        {recharge.hasPendingRecharge && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />

            <div>
              <p className="text-sm font-semibold text-amber-300">
                {recharge.isPaymentSubmitted
                  ? "Payment verification pending"
                  : "Existing recharge request"}
              </p>

              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {recharge.isPaymentSubmitted
                  ? "Do not pay again. Check the status of your existing payment."
                  : "You can resume this request without creating another recharge order."}
              </p>
            </div>
          </div>
        )}

        {/* RECHARGE AMOUNT INPUT */}

        <div>
          <label
            htmlFor="student-wallet-recharge-amount"
            className="mb-2 block text-sm font-medium text-slate-300"
          >
            Recharge amount
          </label>

          <div className="flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-800 px-4 focus-within:border-emerald-500">
            <span className="text-2xl font-medium text-slate-400">₹</span>

            <input
              id="student-wallet-recharge-amount"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              maxLength={12}
              value={displayedAmount}
              disabled={amountDisabled}
              aria-invalid={Boolean(validationError)}
              onChange={(event) => setAmountInput(event.target.value)}
              className="
                min-w-0 flex-1 bg-transparent
                py-4 text-3xl font-bold text-white
                outline-none disabled:opacity-60
              "
              placeholder="0.00"
            />
          </div>

          {/* AMOUNT LIMITS */}

          <p className="mt-2 text-xs text-slate-400">
            Minimum {formatMoney(STUDENT_WALLET_RECHARGE_LIMITS.MIN_AMOUNT)}
            {" · "}
            Maximum {formatMoney(STUDENT_WALLET_RECHARGE_LIMITS.MAX_AMOUNT)}
          </p>

          {validationError && displayedAmount.trim() !== "" && (
            <p className="mt-2 text-xs text-red-400">{validationError}</p>
          )}
        </div>

        {/* PREDEFINED RECHARGE AMOUNTS */}

        <div className="grid grid-cols-3 gap-2">
          {STUDENT_WALLET_RECHARGE_AMOUNTS.map((amount) => {
            const isSelected = validAmount === amount;

            return (
              <button
                key={amount}
                type="button"
                disabled={amountDisabled}
                aria-pressed={isSelected}
                onClick={() => {
                  setAmountInput(paiseToRupeeInput(amount));
                }}
                className={`
                    rounded-lg border px-3 py-3
                    text-sm font-medium transition
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                    ${
                      isSelected
                        ? "border-emerald-500 bg-emerald-500/10 text-emerald-300"
                        : "border-slate-700 bg-slate-800 text-slate-300 hover:border-slate-500"
                    }
                  `}
              >
                ₹{paiseToRupeeInput(amount)}
              </button>
            );
          })}
        </div>

        {/* RECHARGE INFORMATION */}

        <div className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-800/40 p-4">
          <Wallet className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />

          <p className="text-xs leading-relaxed text-slate-300">
            Wallet funds do not expire and cannot be withdrawn. Your balance will be updated after
            successful payment verification.
          </p>
        </div>

        {/* PAYMENT ERROR OR PROCESSING MESSAGE */}

        {recharge.errorMessage && (
          <div
            role="alert"
            className={`rounded-lg border p-3 text-sm ${
              recharge.status === "processing"
                ? "border-amber-500/20 bg-amber-500/10 text-amber-300"
                : "border-red-500/20 bg-red-500/10 text-red-400"
            }`}
          >
            {recharge.errorMessage}
          </div>
        )}

        {/* EXPLICIT NEW REQUEST CONFIRMATION */}

        {recharge.hasPendingRecharge && !recharge.isPaymentSubmitted && !recharge.isBusy && (
          <div>
            {confirmReset ? (
              <div className="space-y-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-4">
                <p className="text-sm text-amber-300">Start a different recharge?</p>

                <p className="text-xs leading-relaxed text-slate-400">
                  This removes the existing request from this screen, but does not cancel its
                  payment order. If you already paid, resume the existing request instead.
                </p>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg bg-slate-800 px-3 py-2 text-xs text-slate-300"
                  >
                    Keep existing request
                  </button>

                  <button
                    type="button"
                    onClick={handleResetRecharge}
                    className="rounded-lg bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-300"
                  >
                    Start new request
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="text-xs font-medium text-slate-400 hover:text-white"
              >
                Start a different recharge
              </button>
            )}
          </div>
        )}

        {/* RECHARGE BUTTON */}

        <button
          type="submit"
          disabled={
            recharge.isBusy ||
            confirmReset ||
            (!recharge.hasPendingRecharge && validAmount === null)
          }
          className="
            flex w-full items-center justify-center
            gap-2 rounded-xl bg-emerald-500
            px-4 py-3.5 text-sm font-semibold
            text-slate-950 transition
            hover:bg-emerald-400
            disabled:cursor-not-allowed
            disabled:opacity-50
          "
        >
          {recharge.isBusy ? (
            <LoaderCircle className="h-4 w-4 animate-spin" />
          ) : recharge.isPaymentSubmitted ? (
            <RefreshCw className="h-4 w-4" />
          ) : (
            <Wallet className="h-4 w-4" />
          )}

          {getButtonLabel()}
        </button>

        {/* PAYMENT PROVIDER INFORMATION */}

        <div className="flex items-center justify-center gap-2">
          <ShieldCheck className="h-4 w-4 text-slate-400" />

          <p className="text-xs text-slate-400">Payment processed through Razorpay</p>
        </div>
      </form>
    </Modal>
  );
}
