import { Ticket, CheckCircle2 } from "lucide-react";

import type { AvailableCoupon } from "../../../types/coupon";

import { formatCouponAmount, formatCouponDiscount } from "../../../utils/coupon";

interface AvailableCouponCardProps {
  coupon: AvailableCoupon;

  isApplied: boolean;

  disabled: boolean;

  onApply: (couponCode: string) => void;
}

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

export default function AvailableCouponCard({
  coupon,
  isApplied,
  disabled,
  onApply,
}: AvailableCouponCardProps) {
  const expiresAt = dateFormatter.format(new Date(coupon.expiresAt));

  return (
    <article
      className={`
                space-y-3 rounded-xl border p-3
                transition
                ${isApplied ? "border-emerald-300 bg-emerald-50" : "border-slate-200 bg-slate-50"}
            `}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Ticket size={18} className="shrink-0 text-emerald-600" aria-hidden="true" />

          <span className="font-semibold text-emerald-700">{formatCouponDiscount(coupon)} OFF</span>
        </div>

        <button
          type="button"
          disabled={disabled || isApplied}
          onClick={() => onApply(coupon.couponCode)}
          className={`
                        inline-flex shrink-0 items-center
                        gap-1 rounded-lg border px-3 py-1.5
                        text-xs font-semibold transition
                        disabled:cursor-not-allowed
                        ${
                          isApplied
                            ? "border-emerald-200 text-emerald-700"
                            : "border-indigo-300 text-indigo-600 hover:bg-indigo-50 disabled:opacity-50"
                        }
                    `}
        >
          {isApplied && <CheckCircle2 size={14} aria-hidden="true" />}

          {isApplied ? "Applied" : "Apply"}
        </button>
      </div>

      <p className="break-all font-mono text-sm font-semibold text-slate-900">
        {coupon.couponCode}
      </p>

      {coupon.description && (
        <p className="wrap-break-word text-xs leading-relaxed text-slate-600">
          {coupon.description}
        </p>
      )}

      <div className="space-y-1 border-t border-slate-200 pt-3">
        <p className="text-sm font-medium text-emerald-700">
          You save {formatCouponAmount(coupon.discountAmount)}
        </p>

        <p className="text-xs text-slate-600">Pay only {formatCouponAmount(coupon.finalAmount)}</p>

        <p className="text-xs text-slate-500">Valid until {expiresAt}</p>
      </div>
    </article>
  );
}
