import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Receipt,
  RefreshCw,
  Wallet,
  CreditCard,
} from "lucide-react";

import type { Refund } from "../../types/refund";

import RefundStatusBadge from "./RefundStatusBadge";

import { formatMoney, formatFinanceDate } from "../../utils/finance";

// ============================================
// COMPONENT PROPS
// ============================================

interface RefundCardProps {
  refund: Refund;

  isRefreshing: boolean;

  isRefreshDisabled: boolean;

  onRefresh: (refundId: string) => Promise<void>;
}

// ============================================
// REFUND CARD
// ============================================

export default function RefundCard({
  refund,
  isRefreshing,
  isRefreshDisabled,
  onRefresh,
}: RefundCardProps) {
  // ============================================
  // DERIVED REFUND STATE
  // ============================================

  const canRefresh = refund.status === "requested" || refund.status === "processing";

  const isWalletRefund = refund.destination === "student_wallet";

  const DestinationIcon = isWalletRefund ? Wallet : CreditCard;

  const destinationLabel = isWalletRefund ? "EDUCATE Wallet" : "Original payment method";

  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {/* ============================================ */}
      {/* REFUND HEADING */}
      {/* ============================================ */}

      <div className="flex flex-wrap items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50">
          <Receipt size={24} className="text-indigo-600" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm text-slate-500">Refund amount</p>

          <h2 className="mt-1 break-words text-2xl font-bold text-slate-900">
            {formatMoney(refund.amount)}
          </h2>
        </div>

        <RefundStatusBadge status={refund.status} />
      </div>

      {/* ============================================ */}
      {/* REFUND DESTINATION */}
      {/* ============================================ */}

      <div
        className={`mt-5 flex items-center gap-3 rounded-xl border p-3 ${
          isWalletRefund ? "border-emerald-100 bg-emerald-50" : "border-indigo-100 bg-indigo-50"
        }`}
      >
        <div
          className={`rounded-lg p-2 ${
            isWalletRefund ? "bg-emerald-100 text-emerald-600" : "bg-indigo-100 text-indigo-600"
          }`}
        >
          <DestinationIcon size={20} />
        </div>

        <div className="min-w-0">
          <p className="text-xs text-slate-500">Refund destination</p>

          <p
            className={`mt-1 text-sm font-semibold ${
              isWalletRefund ? "text-emerald-800" : "text-indigo-800"
            }`}
          >
            {destinationLabel}
          </p>
        </div>
      </div>

      {/* ============================================ */}
      {/* REFUND REASON */}
      {/* ============================================ */}

      <div className="mt-5 rounded-xl bg-slate-50 p-3">
        <p className="text-xs font-semibold text-slate-500">Refund reason</p>

        <p className="mt-1 break-words text-sm text-slate-700">{refund.reason}</p>
      </div>

      {/* ============================================ */}
      {/* REFUND DATES */}
      {/* ============================================ */}

      <div className="mt-5 space-y-3">
        {/* REQUESTED AT */}

        <div className="flex items-start gap-3">
          <CalendarDays size={17} className="mt-0.5 shrink-0 text-indigo-500" />

          <div>
            <p className="text-xs text-slate-500">Requested at</p>

            <p className="mt-1 text-sm font-medium text-slate-700">
              {formatFinanceDate(refund.requestedAt)}
            </p>
          </div>
        </div>

        {/* PROCESSED AT */}

        {refund.processedAt && (
          <div className="flex items-start gap-3">
            <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-600" />

            <div>
              <p className="text-xs text-slate-500">
                {isWalletRefund ? "Credited at" : "Processed at"}
              </p>

              <p className="mt-1 text-sm font-medium text-slate-700">
                {formatFinanceDate(refund.processedAt)}
              </p>
            </div>
          </div>
        )}

        {/* LAST UPDATED */}

        <div className="flex items-start gap-3">
          <RefreshCw size={17} className="mt-0.5 shrink-0 text-slate-400" />

          <div>
            <p className="text-xs text-slate-500">Last updated</p>

            <p className="mt-1 text-sm font-medium text-slate-700">
              {formatFinanceDate(refund.updatedAt)}
            </p>
          </div>
        </div>
      </div>

      {/* ============================================ */}
      {/* REFUND REFERENCES */}
      {/* ============================================ */}

      <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
        {/* REFUND REFERENCE */}

        <div>
          <p className="text-xs text-slate-500">Refund reference</p>

          <p className="mt-1 break-all text-xs font-medium text-slate-700">{refund.refundId}</p>
        </div>

        {/* PAYMENT REFERENCE */}

        <div>
          <p className="text-xs text-slate-500">Payment reference</p>

          <p className="mt-1 break-all text-xs font-medium text-slate-700">{refund.paymentId}</p>
        </div>

        {/* WALLET TRANSACTION REFERENCE */}

        {isWalletRefund && refund.walletTransactionId && (
          <div>
            <p className="text-xs text-slate-500">Wallet transaction reference</p>

            <p className="mt-1 break-all text-xs font-medium text-slate-700">
              {refund.walletTransactionId}
            </p>
          </div>
        )}
      </div>

      {/* ============================================ */}
      {/* PENDING REFUND INFORMATION */}
      {/* ============================================ */}

      {canRefresh && (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
          <p className="text-sm text-amber-800">
            {isWalletRefund
              ? "Your refund is awaiting a wallet credit. Refresh the status to check its progress."
              : "Your refund is awaiting completion. Refresh the status to check its progress."}
          </p>
        </div>
      )}

      {/* ============================================ */}
      {/* SUCCESSFUL WALLET REFUND */}
      {/* ============================================ */}

      {refund.status === "processed" && isWalletRefund && (
        <div className="mt-4 flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
          <CheckCircle2 size={19} className="mt-0.5 shrink-0 text-emerald-600" />

          <div>
            <p className="text-sm font-semibold text-emerald-800">Credited to your wallet</p>

            <p className="mt-1 text-xs leading-relaxed text-emerald-700">
              {formatMoney(refund.amount)} has been credited to your EDUCATE wallet. You can view
              the credit in your wallet transaction history.
            </p>
          </div>
        </div>
      )}

      {/* ============================================ */}
      {/* SUCCESSFUL RAZORPAY REFUND */}
      {/* ============================================ */}

      {refund.status === "processed" && !isWalletRefund && (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
          <p className="text-sm text-emerald-800">
            The refund has been processed. It may take time to appear in your original payment
            method.
          </p>
        </div>
      )}

      {/* ============================================ */}
      {/* FAILED REFUND INFORMATION */}
      {/* ============================================ */}

      {refund.status === "failed" && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3">
          <AlertCircle size={17} className="mt-0.5 shrink-0 text-red-600" />

          <p className="text-sm text-red-700">
            Refund processing failed. Contact support with your refund reference for assistance.
          </p>
        </div>
      )}

      {/* ============================================ */}
      {/* REFRESH ACTION */}
      {/* ============================================ */}

      {canRefresh && (
        <div className="mt-auto pt-5">
          <button
            type="button"
            disabled={isRefreshing || isRefreshDisabled}
            onClick={() => {
              void onRefresh(refund.refundId);
            }}
            className="
                            inline-flex w-full
                            items-center justify-center
                            gap-2 rounded-lg
                            border border-indigo-200
                            px-4 py-2.5
                            text-sm font-semibold
                            text-indigo-600
                            hover:bg-indigo-50
                            disabled:cursor-not-allowed
                            disabled:opacity-50
                        "
          >
            <RefreshCw size={16} className={isRefreshing ? "animate-spin" : ""} />

            {isRefreshing ? "Refreshing..." : "Refresh Refund Status"}
          </button>
        </div>
      )}
    </article>
  );
}
