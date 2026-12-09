import { Input } from "../../../common/ui/Input";

import { Select } from "../../../common/ui/Select";

import type {
  CouponFormValues,
  CouponFormErrors,
  CouponFormFieldChange,
} from "../../../../types/couponForm";

interface CouponDiscountFieldsProps {
  values: CouponFormValues;

  errors: CouponFormErrors;

  disabled: boolean;

  onChange: CouponFormFieldChange;
}

const discountTypeOptions = [
  {
    label: "Percentage Discount",
    value: "percentage",
  },
  {
    label: "Fixed Amount Discount",
    value: "fixed",
  },
];

export default function CouponDiscountFields({
  values,
  errors,
  disabled,
  onChange,
}: CouponDiscountFieldsProps) {
  const isPercentage = values.discountType === "percentage";

  return (
    <section className="space-y-4 border-t border-slate-800 pt-5">
      <div>
        <h3 className="font-semibold text-white">Discount Configuration</h3>

        <p className="mt-1 text-sm text-slate-400">
          Configure discount values and purchase restrictions.
        </p>
      </div>

      <Select
        id="coupon-discount-type"
        label="Discount Type *"
        value={values.discountType}
        options={discountTypeOptions}
        disabled={disabled}
        onChange={(event) => {
          const value = event.target.value;

          if (value !== "percentage" && value !== "fixed") {
            return;
          }

          if (value !== values.discountType) {
            onChange("discountType", value);

            onChange("discountValue", "");

            onChange("maxDiscountAmount", "");
          }
        }}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          id="coupon-discount-value"
          label={isPercentage ? "Discount Percentage (%) *" : "Discount Amount (₹) *"}
          type="number"
          min={isPercentage ? 1 : 0.01}
          max={isPercentage ? 100 : undefined}
          step={isPercentage ? 1 : 0.01}
          placeholder={isPercentage ? "20" : "500"}
          value={values.discountValue}
          error={errors.discountValue}
          disabled={disabled}
          onChange={(event) => onChange("discountValue", event.target.value)}
        />

        <Input
          id="coupon-min-purchase"
          label="Minimum Purchase (₹)"
          type="number"
          min={0}
          step={0.01}
          placeholder="0"
          value={values.minPurchaseAmount}
          error={errors.minPurchaseAmount}
          disabled={disabled}
          onChange={(event) => onChange("minPurchaseAmount", event.target.value)}
        />
      </div>

      {isPercentage && (
        <div>
          <Input
            id="coupon-max-discount"
            label="Maximum Discount (₹)"
            type="number"
            min={0.01}
            step={0.01}
            placeholder="Optional"
            value={values.maxDiscountAmount}
            error={errors.maxDiscountAmount}
            disabled={disabled}
            onChange={(event) => onChange("maxDiscountAmount", event.target.value)}
          />

          <p className="mt-1 text-xs text-slate-500">Leave empty if no maximum discount applies.</p>
        </div>
      )}

      <div className="rounded-lg border border-slate-800 bg-slate-800/30 p-3">
        <p className="text-xs leading-relaxed text-slate-400">
          Coupon discounts are applied to the course's current selling price. The final payable
          amount must be at least ₹1.
        </p>
      </div>
    </section>
  );
}
