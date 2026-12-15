import { CheckCircle2, AlertCircle } from "lucide-react";

import type { CancelLiveSessionResult } from "../../../types/liveSession";

interface LiveSessionRefundSummaryProps {
  result: CancelLiveSessionResult;
}

const REFUND_METRICS = [
  {
    key: "total",
    label: "Total Refunds",
    textClass: "text-white",
    backgroundClass: "bg-slate-800",
  },
  {
    key: "processed",
    label: "Processed",
    textClass: "text-emerald-400",
    backgroundClass: "bg-emerald-500/10",
  },
  {
    key: "processing",
    label: "Processing",
    textClass: "text-amber-400",
    backgroundClass: "bg-amber-500/10",
  },
  {
    key: "failed",
    label: "Failed",
    textClass: "text-red-400",
    backgroundClass: "bg-red-500/10",
  },
  {
    key: "followUpRequired",
    label: "Follow-up Required",
    textClass: "text-orange-400",
    backgroundClass: "bg-orange-500/10",
  },
] as const;

// ============================================
// REFUND SUMMARY
// ============================================

export default function LiveSessionRefundSummary({ result }: LiveSessionRefundSummaryProps) {
  const { refunds } = result;

  const hasOutstandingRefunds =
    refunds.processing > 0 || refunds.failed > 0 || refunds.followUpRequired > 0;

  return (
    <section role="status" className="rounded-xl border border-slate-800 bg-slate-900 p-6">
      {/* CANCELLATION RESULT */}

      <div className="flex items-start gap-3">
        <CheckCircle2 size={25} className="mt-1 shrink-0 text-emerald-400" />

        <div>
          <h2 className="text-lg font-semibold text-white">
            {result.alreadyCancelled
              ? "Session Already Cancelled"
              : "Session Cancelled Successfully"}
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Cancellation completed. Review the refund processing results returned by the server.
          </p>
        </div>
      </div>

      {/* REFUND COUNTERS */}

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {REFUND_METRICS.map((metric) => (
          <div
            key={metric.key}
            className={`
              rounded-lg p-4
              ${metric.backgroundClass}
            `}
          >
            <p className="text-xs text-slate-400">{metric.label}</p>

            <p
              className={`
                mt-2 text-2xl font-bold
                ${metric.textClass}
              `}
            >
              {refunds[metric.key]}
            </p>
          </div>
        ))}
      </div>

      {/* NO REFUND REQUESTS */}

      {refunds.total === 0 && (
        <p className="mt-5 text-sm text-slate-400">
          No refund requests were returned by this cancellation operation.
        </p>
      )}

      {/* ALL REFUNDS PROCESSED */}

      {refunds.total > 0 && refunds.processed === refunds.total && !hasOutstandingRefunds && (
        <div className="mt-5 rounded-lg bg-emerald-500/10 p-4 text-sm text-emerald-400">
          All reported refund requests have been processed by the payment gateway.
        </div>
      )}

      {/* OUTSTANDING REFUNDS */}

      {hasOutstandingRefunds && (
        <div className="mt-5 flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-4">
          <AlertCircle size={20} className="mt-0.5 shrink-0 text-amber-400" />

          <div>
            <p className="text-sm font-medium text-amber-400">Refund Processing Incomplete</p>

            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              The session has been cancelled, but some refunds are still processing, have failed, or
              require further attention.
            </p>
          </div>
        </div>
      )}

      <p className="mt-4 text-xs text-slate-500">
        These results reflect the cancellation operation and are not a live refund status tracker.
      </p>
    </section>
  );
}
