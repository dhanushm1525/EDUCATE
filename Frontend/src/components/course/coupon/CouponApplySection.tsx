import { useId } from "react";

import { Ticket, CheckCircle2, LoaderCircle, X } from "lucide-react";

import type { CouponValidationResult } from "../../../types/coupon";

import { formatCouponAmount } from "../../../utils/coupon";

interface CouponApplySectionProps {
  couponCode: string;

  appliedCoupon: CouponValidationResult | null;

  isApplying: boolean;

  errorMessage: string;

  disabled: boolean;

  onCodeChange: (value: string) => void;

  onApply: () => void;

  onRemove: () => void;
}

export default function CouponApplySection({
  couponCode,
  appliedCoupon,
  isApplying,
  errorMessage,
  disabled,
  onCodeChange,
  onApply,
  onRemove,
}: CouponApplySectionProps) {
  const inputId = useId();

  const errorId = `${inputId}-error`;

  const isDisabled = disabled || isApplying;

  const handleApply = (): void => {
    if (isDisabled || appliedCoupon || !couponCode.trim()) {
      return;
    }

    onApply();
  };

  return (
    <section className="space-y-3 border-t border-slate-100 pt-5">
      {/* SECTION HEADING */}

      <div className="flex items-center gap-2">
        <Ticket size={18} className="text-indigo-600" />

        <h3 className="text-sm font-semibold text-slate-900">Have a coupon code?</h3>
      </div>

      {/* APPLIED COUPON */}

      {appliedCoupon ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />

              <span className="break-all text-sm font-semibold text-emerald-800">
                {appliedCoupon.couponCode}
              </span>
            </div>

            <button
              type="button"
              disabled={isDisabled}
              onClick={onRemove}
              aria-label={`Remove coupon ${appliedCoupon.couponCode}`}
              className="flex shrink-0 items-center gap-1 text-xs font-medium text-slate-600 transition hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X size={14} />
              Remove
            </button>
          </div>

          <p role="status" className="mt-2 text-xs leading-relaxed text-emerald-700">
            Coupon applied! You save {formatCouponAmount(appliedCoupon.discountAmount)}.
          </p>
        </div>
      ) : (
        <>
          {/* COUPON INPUT */}

          <label htmlFor={inputId} className="sr-only">
            Coupon code
          </label>

          <div className="flex items-stretch gap-2">
            <input
              id={inputId}
              type="text"
              value={couponCode}
              maxLength={30}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="Enter coupon code"
              disabled={isDisabled}
              aria-invalid={Boolean(errorMessage)}
              aria-describedby={errorMessage ? errorId : undefined}
              onChange={(event) => onCodeChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                  event.preventDefault();

                  handleApply();
                }
              }}
              className={`min-w-0 flex-1 rounded-lg border bg-white px-3 py-2.5 text-sm uppercase text-slate-900 outline-none transition placeholder:normal-case placeholder:text-slate-400 disabled:cursor-not-allowed disabled:bg-slate-50 ${
                errorMessage
                  ? "border-red-300 focus:border-red-500"
                  : "border-slate-200 focus:border-indigo-500"
              }`}
            />

            <button
              type="button"
              disabled={isDisabled || !couponCode.trim()}
              onClick={handleApply}
              className="flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-indigo-600 px-3 py-2.5 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isApplying ? (
                <>
                  <LoaderCircle size={15} className="animate-spin" />
                  Applying
                </>
              ) : (
                "Apply"
              )}
            </button>
          </div>

          {/* VALIDATION ERROR */}

          {errorMessage && (
            <p id={errorId} role="alert" className="text-xs leading-relaxed text-red-600">
              {errorMessage}
            </p>
          )}
        </>
      )}

      {/* INFORMATION */}

      <p className="text-xs leading-relaxed text-slate-400">
        Only one coupon can be applied per purchase. Discounts are revalidated during checkout.
      </p>
    </section>
  );
}
