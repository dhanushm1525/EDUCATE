import { Input } from "../../../common/ui/Input";

import type { CouponRecord } from "../../../../types/coupon";

import type {
  CouponFormValues,
  CouponFormErrors,
  CouponFormFieldChange,
} from "../../../../types/couponForm";

interface CouponUsageFieldsProps {
  values: CouponFormValues;

  errors: CouponFormErrors;

  coupon?: CouponRecord;

  disabled: boolean;

  onChange: CouponFormFieldChange;
}

export default function CouponUsageFields({
  values,
  errors,
  coupon,
  disabled,
  onChange,
}: CouponUsageFieldsProps) {
  const occupiedUsage = coupon ? coupon.usedCount + coupon.reservedCount : 0;

  const minimumPerUserLimit = coupon && occupiedUsage > 0 ? coupon.perUserLimit : 1;

  return (
    <section className="space-y-4 border-t border-slate-800 pt-5">
      <div>
        <h3 className="font-semibold text-white">Usage Restrictions</h3>

        <p className="mt-1 text-sm text-slate-400">
          Control how many times the coupon can be used.
        </p>
      </div>

      {coupon && (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-slate-800 p-3">
            <p className="text-xs text-slate-400">Redeemed</p>

            <p className="mt-1 text-xl font-semibold text-emerald-400">{coupon.usedCount}</p>
          </div>

          <div className="rounded-lg border border-slate-800 p-3">
            <p className="text-xs text-slate-400">Reserved</p>

            <p className="mt-1 text-xl font-semibold text-amber-400">{coupon.reservedCount}</p>
          </div>
        </div>
      )}

      <label className="flex cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          checked={values.unlimitedUsage}
          disabled={disabled}
          className="h-4 w-4 accent-indigo-500"
          onChange={(event) => onChange("unlimitedUsage", event.target.checked)}
        />

        <span className="text-sm text-slate-300">Unlimited total usage</span>
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          id="coupon-usage-limit"
          label="Total Usage Limit"
          type="number"
          min={Math.max(1, occupiedUsage)}
          step={1}
          placeholder={values.unlimitedUsage ? "Unlimited" : "100"}
          value={values.unlimitedUsage ? "" : values.usageLimit}
          error={values.unlimitedUsage ? undefined : errors.usageLimit}
          disabled={disabled || values.unlimitedUsage}
          onChange={(event) => onChange("usageLimit", event.target.value)}
        />

        <Input
          id="coupon-per-user-limit"
          label="Per-user Limit *"
          type="number"
          min={minimumPerUserLimit}
          step={1}
          value={values.perUserLimit}
          error={errors.perUserLimit}
          disabled={disabled}
          onChange={(event) => onChange("perUserLimit", event.target.value)}
        />
      </div>

      {occupiedUsage > 0 && (
        <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
          <p className="text-xs leading-relaxed text-amber-400">
            This coupon has {occupiedUsage} occupied allocations. The total usage limit cannot be
            lower than this value, and the existing per-user limit cannot be reduced.
          </p>
        </div>
      )}
    </section>
  );
}
