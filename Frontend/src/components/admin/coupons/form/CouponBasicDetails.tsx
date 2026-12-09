import { Input } from "../../../common/ui/Input";

import { Textarea } from "../../../common/ui/Textarea";

import type {
  CouponFormValues,
  CouponFormErrors,
  CouponFormFieldChange,
} from "../../../../types/couponForm";

interface CouponBasicDetailsProps {
  values: CouponFormValues;

  errors: CouponFormErrors;

  isEditMode: boolean;

  disabled: boolean;

  onChange: CouponFormFieldChange;
}

export default function CouponBasicDetails({
  values,
  errors,
  isEditMode,
  disabled,
  onChange,
}: CouponBasicDetailsProps) {
  return (
    <section className="space-y-4">
      <div>
        <h3 className="font-semibold text-white">Basic Information</h3>

        <p className="mt-1 text-sm text-slate-400">Define the coupon code and description.</p>
      </div>

      <div>
        <Input
          id="coupon-code"
          label="Coupon Code *"
          placeholder="e.g. WELCOME20"
          value={values.code}
          error={errors.code}
          maxLength={30}
          disabled={disabled || isEditMode}
          autoComplete="off"
          onChange={(event) => onChange("code", event.target.value.toUpperCase())}
        />

        <p className="mt-1 text-xs text-slate-500">
          {isEditMode
            ? "Coupon code cannot be changed after creation."
            : "Use 3–30 letters, numbers, underscores or hyphens."}
        </p>
      </div>

      <Textarea
        id="coupon-description"
        label="Description"
        placeholder="Enter coupon description..."
        value={values.description}
        error={errors.description}
        maxLength={500}
        rows={3}
        disabled={disabled}
        onChange={(event) => onChange("description", event.target.value)}
      />

      <p className="text-right text-xs text-slate-500">{values.description.length}/500</p>
    </section>
  );
}
