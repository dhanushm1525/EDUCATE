import { Input } from "../../../common/ui/Input";

import type {
  CouponFormValues,
  CouponFormErrors,
  CouponFormFieldChange,
} from "../../../../types/couponForm";

interface CouponValidityFieldsProps {
  values: CouponFormValues;

  errors: CouponFormErrors;

  isEditMode: boolean;

  disabled: boolean;

  onChange: CouponFormFieldChange;
}

export default function CouponValidityFields({
  values,
  errors,
  isEditMode,
  disabled,
  onChange,
}: CouponValidityFieldsProps) {
  return (
    <section className="space-y-4 border-t border-slate-800 pt-5">
      <div>
        <h3 className="font-semibold text-white">Validity Period</h3>

        <p className="mt-1 text-sm text-slate-400">
          Schedule when the coupon becomes available and when it expires.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          id="coupon-starts-at"
          label="Start Date and Time *"
          type="datetime-local"
          value={values.startsAt}
          error={errors.startsAt}
          disabled={disabled}
          onChange={(event) => onChange("startsAt", event.target.value)}
        />

        <Input
          id="coupon-expires-at"
          label="Expiry Date and Time *"
          type="datetime-local"
          value={values.expiresAt}
          error={errors.expiresAt}
          disabled={disabled}
          onChange={(event) => onChange("expiresAt", event.target.value)}
        />
      </div>

      <p className="text-xs leading-relaxed text-slate-500">
        Dates and times are displayed in your local timezone and converted to UTC before being
        saved.
      </p>

      {!isEditMode && (
        <div className="rounded-lg border border-slate-800 p-4">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={values.isActive}
              disabled={disabled}
              className="mt-1 h-4 w-4 accent-indigo-500"
              onChange={(event) => onChange("isActive", event.target.checked)}
            />

            <div>
              <p className="text-sm font-medium text-slate-200">Enable Coupon</p>

              <p className="mt-1 text-xs text-slate-400">
                Allow eligible learners to use this coupon during its configured validity period.
              </p>
            </div>
          </label>
        </div>
      )}

      {isEditMode && (
        <div className="rounded-lg border border-slate-800 bg-slate-800/30 p-3">
          <p className="text-xs text-slate-400">
            Coupon activation can be managed separately from the coupon management table.
          </p>
        </div>
      )}
    </section>
  );
}
