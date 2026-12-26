import { useEffect, useRef } from "react";

import { X, Wallet, CreditCard, Loader2, AlertCircle, RefreshCw } from "lucide-react";

import { formatCouponAmount } from "../../utils/coupon";

import type { useWalletPurchaseBalance } from "../../hooks/useWalletPurchaseBalance";

// ============================================
// COMPONENT PROPS
// ============================================

interface CoursePaymentMethodModalProps {
  courseTitle: string;

  amount: number;

  isTeacher: boolean;

  isProcessing: boolean;

  errorMessage?: string | null;

  balance: ReturnType<typeof useWalletPurchaseBalance>;

  onClose: () => void;

  onPayWithWallet: () => void;

  onPayWithRazorpay: () => void;
}

// ============================================
// COURSE PAYMENT METHOD MODAL
// ============================================

export default function CoursePaymentMethodModal({
  courseTitle,
  amount,
  isTeacher,
  isProcessing,
  errorMessage,
  balance,
  onClose,
  onPayWithWallet,
  onPayWithRazorpay,
}: CoursePaymentMethodModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  // ============================================
  // OPEN ACCESSIBLE MODAL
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
  // PAYMENT BALANCE
  // ============================================

  const wallet = balance.data;

  const hasSufficientBalance = balance.canAfford(amount);

  const remainingBalance =
    hasSufficientBalance && wallet ? wallet.totalAvailableBalance - amount : 0;

  const insufficientAmount = wallet ? Math.max(0, amount - wallet.totalAvailableBalance) : 0;

  const formattedAmount = formatCouponAmount(amount);

  // ============================================
  // RENDER MODAL
  // ============================================

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="course-payment-method-title"
      onCancel={(event) => {
        event.preventDefault();

        if (!isProcessing) {
          onClose();
        }
      }}
      className="
        m-auto
        max-h-[90dvh]
        w-[calc(100%-2rem)]
        max-w-lg
        overflow-y-auto
        rounded-2xl
        bg-white
        p-0
        text-slate-900
        shadow-2xl
        backdrop:bg-slate-950/60
        backdrop:backdrop-blur-sm
      "
    >
      {/* MODAL HEADER */}

      <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
        <div>
          <h2 id="course-payment-method-title" className="text-xl font-bold text-slate-900">
            Choose payment method
          </h2>

          <p className="mt-1 text-sm text-slate-500">{courseTitle}</p>
        </div>

        <button
          type="button"
          aria-label="Close payment options"
          disabled={isProcessing}
          onClick={onClose}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
        >
          <X size={20} />
        </button>
      </div>

      <div className="space-y-4 p-5">
        {/* TOTAL PAYABLE */}

        <div className="rounded-xl bg-slate-100 p-4">
          <p className="text-sm text-slate-500">Total payable</p>

          <p className="mt-1 text-3xl font-bold text-slate-900">{formattedAmount}</p>
        </div>

        {/* PAYMENT ERROR */}

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0" />

            <span>{errorMessage}</span>
          </div>
        )}

        {/* EDUCATE WALLET */}

        <section className="space-y-4 rounded-xl border border-indigo-200 bg-indigo-50/30 p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-100 p-3 text-indigo-600">
              <Wallet size={23} />
            </div>

            <div>
              <h3 className="font-semibold text-slate-900">EDUCATE Wallet</h3>

              <p className="text-xs text-slate-500">Pay using your available balance</p>
            </div>
          </div>

          {/* LOADING BALANCE */}

          {balance.isLoading && (
            <div role="status" className="flex items-center gap-2 py-3 text-sm text-slate-500">
              <Loader2 size={17} className="animate-spin" />
              Checking wallet balance...
            </div>
          )}

          {/* BALANCE FETCH ERROR */}

          {balance.errorMessage && (
            <div className="space-y-2">
              <p className="text-sm text-red-600">Unable to retrieve wallet balance.</p>

              <button
                type="button"
                disabled={isProcessing}
                onClick={balance.refresh}
                className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 disabled:opacity-50"
              >
                <RefreshCw size={14} />
                Retry
              </button>
            </div>
          )}

          {/* WALLET BALANCE DETAILS */}

          {wallet && (
            <div className="space-y-2 rounded-lg bg-white p-3">
              {isTeacher && (
                <>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-slate-500">Recharge and refunds</span>

                    <span className="font-medium">
                      {formatCouponAmount(wallet.studentWalletBalance)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-slate-500">Available earnings</span>

                    <span className="font-medium">
                      {formatCouponAmount(wallet.teacherAvailableBalance)}
                    </span>
                  </div>

                  <div className="border-t border-slate-200" />
                </>
              )}

              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-slate-600">Available balance</span>

                <span className="font-bold text-slate-900">
                  {formatCouponAmount(wallet.totalAvailableBalance)}
                </span>
              </div>

              {hasSufficientBalance ? (
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-slate-500">Balance after purchase</span>

                  <span className="font-medium text-emerald-600">
                    {formatCouponAmount(remainingBalance)}
                  </span>
                </div>
              ) : (
                <div className="rounded-lg bg-amber-50 p-2.5 text-xs text-amber-700">
                  Insufficient wallet balance. You need an additional{" "}
                  {formatCouponAmount(insufficientAmount)}.
                </div>
              )}
            </div>
          )}

          {/* WALLET PAYMENT BUTTON */}

          <button
            type="button"
            disabled={isProcessing || !hasSufficientBalance}
            onClick={onPayWithWallet}
            className="
              flex w-full items-center justify-center gap-2
              rounded-xl bg-indigo-600 px-4 py-3
              text-sm font-semibold text-white
              transition hover:bg-indigo-700
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >
            {isProcessing ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Processing payment...
              </>
            ) : (
              <>
                <Wallet size={17} />
                Pay {formattedAmount} with wallet
              </>
            )}
          </button>
        </section>

        {/* RAZORPAY PAYMENT */}

        <section className="space-y-4 rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-slate-100 p-3 text-slate-600">
              <CreditCard size={23} />
            </div>

            <div>
              <h3 className="font-semibold text-slate-900">Razorpay</h3>

              <p className="text-xs text-slate-500">UPI, cards and net banking</p>
            </div>
          </div>

          <button
            type="button"
            disabled={isProcessing}
            onClick={onPayWithRazorpay}
            className="
              flex w-full items-center justify-center gap-2
              rounded-xl border border-slate-300
              bg-white px-4 py-3 text-sm
              font-semibold text-slate-700
              transition hover:bg-slate-50
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >
            Continue with Razorpay
          </button>
        </section>
      </div>
    </dialog>
  );
}
