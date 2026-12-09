import type { CouponValidationResult } from "../../../types/coupon";

import { formatCouponAmount } from "../../../utils/coupon";

interface CouponPriceSummaryProps {
  appliedCoupon: CouponValidationResult;
}

export default function CouponPriceSummary({ appliedCoupon }: CouponPriceSummaryProps) {
  const { originalAmount, discountAmount, finalAmount, couponCode } = appliedCoupon;

  return (
    <section
      aria-label="Coupon pricing summary"
      className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
    >
      {/* HEADING */}

      <h3 className="text-sm font-semibold text-slate-900">Price summary</h3>

      {/* ORIGINAL SELLING PRICE */}

      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="text-slate-600">Course selling price</span>

        <span className="shrink-0 font-medium text-slate-900">
          {formatCouponAmount(originalAmount)}
        </span>
      </div>

      {/* COUPON DISCOUNT */}

      <div className="flex items-start justify-between gap-3 text-sm">
        <div className="min-w-0">
          <p className="text-slate-600">Coupon discount</p>

          <p className="mt-0.5 break-all text-xs font-medium text-emerald-700">{couponCode}</p>
        </div>

        <span className="shrink-0 font-medium text-emerald-700">
          -{formatCouponAmount(discountAmount)}
        </span>
      </div>

      {/* FINAL PAYABLE AMOUNT */}

      <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-3">
        <span className="text-sm font-semibold text-slate-900">Total payable</span>

        <span className="text-lg font-bold text-slate-900">{formatCouponAmount(finalAmount)}</span>
      </div>

      {/* SAVINGS */}

      <div className="rounded-lg bg-emerald-50 px-3 py-2 text-center">
        <p className="text-xs font-medium text-emerald-700">
          Additional savings of {formatCouponAmount(discountAmount)}
        </p>
      </div>
    </section>
  );
}
