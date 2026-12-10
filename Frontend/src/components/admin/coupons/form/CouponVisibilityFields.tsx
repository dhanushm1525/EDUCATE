import { Globe, Lock, Info } from "lucide-react";

import type {
  CouponFormValues,
  CouponFormErrors,
  CouponFormFieldChange,
} from "../../../../types/couponForm";

import type { CouponVisibility } from "../../../../types/coupon";

interface CouponVisibilityFieldsProps {
  values: CouponFormValues;
  errors: CouponFormErrors;
  disabled: boolean;
  onChange: CouponFormFieldChange;
}

const visibilityOptions = [
  {
    value: "public",
    title: "Public coupon",
    description: "Eligible learners can discover this coupon in the available coupons section.",
    icon: Globe,
  },
  {
    value: "private",
    title: "Private coupon",
    description: "Learners must manually enter the coupon code.",
    icon: Lock,
  },
] as const;

export default function CouponVisibilityFields({
  values,
  errors,
  disabled,
  onChange,
}: CouponVisibilityFieldsProps) {
  const handleChange = (visibility: CouponVisibility): void => {
    if (disabled) {
      return;
    }

    onChange("visibility", visibility);
  };

  return (
    <fieldset
      disabled={disabled}
      className="space-y-4"
      aria-describedby={errors.visibility ? "coupon-visibility-error" : undefined}
    >
      <legend className="font-semibold text-white">Coupon Visibility</legend>

      <p className="text-sm text-slate-400">Choose how learners can discover this coupon.</p>

      <div className="grid gap-3 sm:grid-cols-2">
        {visibilityOptions.map((option) => {
          const Icon = option.icon;

          const selected = values.visibility === option.value;

          return (
            <label
              key={option.value}
              className={`
                                flex cursor-pointer items-start
                                gap-3 rounded-xl border p-4
                                transition
                                ${
                                  selected
                                    ? "border-indigo-500 bg-indigo-500/10"
                                    : "border-slate-700 bg-slate-800/40 hover:border-slate-500"
                                }
                                ${disabled ? "cursor-not-allowed opacity-60" : ""}
                            `}
            >
              <Icon
                size={20}
                className={selected ? "shrink-0 text-indigo-400" : "shrink-0 text-slate-400"}
                aria-hidden="true"
              />

              <div className="flex-1">
                <p className="text-sm font-medium text-white">{option.title}</p>

                <p className="mt-1 text-xs leading-relaxed text-slate-400">{option.description}</p>
              </div>

              <input
                type="radio"
                name="coupon-visibility"
                value={option.value}
                checked={selected}
                disabled={disabled}
                onChange={() => handleChange(option.value)}
                className="mt-1 shrink-0 accent-indigo-500"
              />
            </label>
          );
        })}
      </div>

      {errors.visibility && (
        <p id="coupon-visibility-error" role="alert" className="text-xs text-red-400">
          {errors.visibility}
        </p>
      )}

      <div className="flex items-start gap-2 rounded-lg border border-slate-800 bg-slate-800/30 p-3">
        <Info size={16} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />

        <p className="text-xs leading-relaxed text-slate-400">
          {values.visibility === "public"
            ? "Only eligible learners will see this coupon. All usage limits, course restrictions and validity rules still apply."
            : "This coupon is hidden from the available coupons list but can still be applied manually by eligible learners."}
        </p>
      </div>
    </fieldset>
  );
}
