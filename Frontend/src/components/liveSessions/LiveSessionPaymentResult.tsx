import { AlertCircle, CheckCircle2, Clock, Receipt } from "lucide-react";

import type { VerifyLiveSessionPaymentResult as PaymentResult } from "../../types/learnerLiveSession";

interface LiveSessionPaymentResultProps {
  result: PaymentResult;
}

// ============================================
// PAYMENT RESULT
// ============================================

export default function LiveSessionPaymentResult({ result }: LiveSessionPaymentResultProps) {
  // ============================================
  // CONFIRMED BOOKING
  // ============================================

  if (result.outcome === "confirmed") {
    return (
      <section className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100">
          <CheckCircle2 size={30} className="text-emerald-600" />
        </div>

        <h2 className="mt-4 text-xl font-bold text-slate-900">Booking Confirmed</h2>

        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Your payment has been verified successfully. Your seat for this live session is confirmed.
        </p>

        <div className="mt-5 space-y-3 rounded-lg bg-slate-50 p-4">
          <div>
            <p className="text-xs font-medium text-slate-500">Booking reference</p>

            <p className="mt-1 break-all text-sm font-semibold text-slate-800">
              {result.bookingId}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-500">Payment reference</p>

            <p className="mt-1 break-all text-sm font-semibold text-slate-800">
              {result.paymentId}
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 text-sm font-medium text-emerald-700">
          <CheckCircle2 size={16} />
          Payment verified
        </div>
      </section>
    );
  }

  // ============================================
  // REFUND OUTCOME
  // ============================================

  const isRefunded = result.outcome === "refunded";

  const hasFailed = result.refundStatus === "failed";

  return (
    <section className="rounded-2xl border border-amber-200 bg-white p-6 shadow-sm">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-100">
        {isRefunded ? (
          <CheckCircle2 size={28} className="text-emerald-600" />
        ) : hasFailed ? (
          <AlertCircle size={28} className="text-red-600" />
        ) : (
          <Clock size={28} className="text-amber-600" />
        )}
      </div>

      <h2 className="mt-4 text-xl font-bold text-slate-900">
        {isRefunded
          ? "Refund Processed"
          : hasFailed
            ? "Refund Requires Attention"
            : "Refund Pending"}
      </h2>

      <p className="mt-2 text-sm leading-relaxed text-slate-600">
        {isRefunded
          ? "Your booking could not be confirmed, and the payment refund has been processed."
          : hasFailed
            ? "Your booking could not be confirmed, and the refund was unsuccessful. Please contact support with your refund reference."
            : "Your booking could not be confirmed. A refund has been initiated and requires further processing."}
      </p>

      <div className="mt-5 space-y-3 rounded-lg bg-slate-50 p-4">
        <div>
          <p className="text-xs font-medium text-slate-500">Payment reference</p>

          <p className="mt-1 break-all text-sm font-semibold text-slate-800">{result.paymentId}</p>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-500">Refund reference</p>

          <p className="mt-1 break-all text-sm font-semibold text-slate-800">{result.refundId}</p>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-500">Refund status</p>

          <p className="mt-1 text-sm font-semibold capitalize text-slate-800">
            {result.refundStatus}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-start gap-2 text-sm text-slate-500">
        <Receipt size={17} className="mt-0.5 shrink-0" />

        <span>Keep these references for payment-related support.</span>
      </div>
    </section>
  );
}
