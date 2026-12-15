import { AlertCircle, CalendarDays, CheckCircle2, Receipt, RefreshCw } from "lucide-react";

import type { Refund } from "../../types/refund";

import RefundStatusBadge from "./RefundStatusBadge";

interface RefundCardProps {
  refund: Refund;

  isRefreshing: boolean;

  isRefreshDisabled: boolean;

  onRefresh: (refundId: string) => Promise<void>;
}

// ============================================
// FORMATTERS
// ============================================

const priceFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",

  currency: "INR",

  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",

  month: "short",

  year: "numeric",

  hour: "numeric",

  minute: "2-digit",
});

function formatDate(value: string): string {
  const date = new Date(value);

  return Number.isFinite(date.getTime()) ? dateFormatter.format(date) : "Unavailable";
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
  const canRefresh = refund.status === "requested" || refund.status === "processing";

  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {/* Refund heading */}

      <div className="flex flex-wrap items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50">
          <Receipt size={24} className="text-indigo-600" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm text-slate-500">Refund amount</p>

          <h2 className="mt-1 text-2xl font-bold text-slate-900">
            {priceFormatter.format(refund.amount / 100)}
          </h2>
        </div>

        <RefundStatusBadge status={refund.status} />
      </div>

      {/* Refund reason */}

      <div className="mt-5 rounded-xl bg-slate-50 p-3">
        <p className="text-xs font-semibold text-slate-500">Refund reason</p>

        <p className="mt-1 break-words text-sm text-slate-700">{refund.reason}</p>
      </div>

      {/* Refund dates */}

      <div className="mt-5 space-y-3">
        <div className="flex items-start gap-3">
          <CalendarDays size={17} className="mt-0.5 shrink-0 text-indigo-500" />

          <div>
            <p className="text-xs text-slate-500">Requested at</p>

            <p className="mt-1 text-sm font-medium text-slate-700">
              {formatDate(refund.requestedAt)}
            </p>
          </div>
        </div>

        {refund.processedAt && (
          <div className="flex items-start gap-3">
            <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-600" />

            <div>
              <p className="text-xs text-slate-500">Processed at</p>

              <p className="mt-1 text-sm font-medium text-slate-700">
                {formatDate(refund.processedAt)}
              </p>
            </div>
          </div>
        )}

        <div className="flex items-start gap-3">
          <RefreshCw size={17} className="mt-0.5 shrink-0 text-slate-400" />

          <div>
            <p className="text-xs text-slate-500">Last updated</p>

            <p className="mt-1 text-sm font-medium text-slate-700">
              {formatDate(refund.updatedAt)}
            </p>
          </div>
        </div>
      </div>

      {/* Refund references */}

      <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
        <div>
          <p className="text-xs text-slate-500">Refund reference</p>

          <p className="mt-1 break-all text-xs font-medium text-slate-700">{refund.refundId}</p>
        </div>

        <div>
          <p className="text-xs text-slate-500">Payment reference</p>

          <p className="mt-1 break-all text-xs font-medium text-slate-700">{refund.paymentId}</p>
        </div>
      </div>

      {/* Pending refund information */}

      {canRefresh && (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
          <p className="text-sm text-amber-800">
            Your refund is awaiting completion. Refresh the status to check its progress.
          </p>
        </div>
      )}

      {/* Processed refund information */}

      {refund.status === "processed" && (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
          <p className="text-sm text-emerald-800">
            The refund has been processed. It may take time to appear in your original payment
            method.
          </p>
        </div>
      )}

      {/* Failed refund information */}

      {refund.status === "failed" && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3">
          <AlertCircle size={17} className="mt-0.5 shrink-0 text-red-600" />

          <p className="text-sm text-red-700">
            Refund processing failed. Contact support with your refund reference for assistance.
          </p>
        </div>
      )}

      {/* Refresh action */}

      {canRefresh && (
        <div className="mt-auto pt-5">
          <button
            type="button"
            disabled={isRefreshing || isRefreshDisabled}
            onClick={() => {
              void onRefresh(refund.refundId);
            }}
            className="
              inline-flex w-full items-center
              justify-center gap-2 rounded-lg
              border border-indigo-200
              px-4 py-2.5 text-sm font-semibold
              text-indigo-600 hover:bg-indigo-50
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
