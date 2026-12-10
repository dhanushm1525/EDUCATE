import { Modal } from "../../../common/ui/Modal";
import { Button } from "../../../common/ui/Button";

import CouponBasicDetails from "./CouponBasicDetails";
import CouponVisibilityFields from "./CouponVisibilityFields";
import CouponDiscountFields from "./CouponDiscountFields";
import CouponUsageFields from "./CouponUsageFields";
import CouponCourseSelector from "./CouponCourseSelector";
import CouponValidityFields from "./CouponValidityFields";

import { useCouponForm } from "../../../../hooks/useCouponForm";

import type { CouponRecord, CreateCouponInput, UpdateCouponInput } from "../../../../types/coupon";

interface CouponFormModalProps {
  open: boolean;

  coupon?: CouponRecord;

  isSaving: boolean;

  onClose: () => void;

  onCreate: (input: CreateCouponInput) => Promise<boolean>;

  onUpdate: (couponId: string, input: UpdateCouponInput) => Promise<boolean>;
}

type CouponFormContentProps = Omit<CouponFormModalProps, "open">;

// ============================================
// FORM CONTENT
// ============================================

function CouponFormContent({
  coupon,
  isSaving,
  onClose,
  onCreate,
  onUpdate,
}: CouponFormContentProps) {
  const {
    values,
    errors,
    formError,

    isEditMode,
    isSubmitting,

    changeField,
    toggleCourse,
    handleSubmit,
  } = useCouponForm({
    coupon,
    onCreate,
    onUpdate,
    onSuccess: onClose,
  });

  const disabled = isSaving || isSubmitting;

  const handleClose = (): void => {
    if (disabled) {
      return;
    }

    onClose();
  };

  return (
    <Modal
      open={true}
      onClose={handleClose}
      title={isEditMode ? "Edit Coupon" : "Create Coupon"}
      description={
        isEditMode
          ? `Update the configuration for ${coupon?.code}.`
          : "Create a promotional discount for eligible courses."
      }
      width="lg"
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-6">
        {/* BASIC INFORMATION */}

        <CouponBasicDetails
          values={values}
          errors={errors}
          isEditMode={isEditMode}
          disabled={disabled}
          onChange={changeField}
        />

        {/* COUPON VISIBILITY */}

        <CouponVisibilityFields
          values={values}
          errors={errors}
          disabled={disabled}
          onChange={changeField}
        />

        {/* DISCOUNT CONFIGURATION */}

        <CouponDiscountFields
          values={values}
          errors={errors}
          disabled={disabled}
          onChange={changeField}
        />

        {/* USAGE RESTRICTIONS */}

        <CouponUsageFields
          values={values}
          errors={errors}
          coupon={coupon}
          disabled={disabled}
          onChange={changeField}
        />

        {/* COURSE SELECTION */}

        <CouponCourseSelector
          values={values}
          errors={errors}
          disabled={disabled}
          onChange={changeField}
          onToggleCourse={toggleCourse}
        />

        {/* VALIDITY PERIOD */}

        <CouponValidityFields
          values={values}
          errors={errors}
          isEditMode={isEditMode}
          disabled={disabled}
          onChange={changeField}
        />

        {/* FORM VALIDATION SUMMARY */}

        {Object.values(errors).some(Boolean) && (
          <div role="alert" className="rounded-lg border border-red-500/20 bg-red-500/5 p-3">
            <p className="text-sm text-red-400">
              Please correct the highlighted fields before continuing.
            </p>
          </div>
        )}

        {/* SUBMISSION ERROR */}

        {formError && (
          <div role="alert" className="rounded-lg border border-red-500/20 bg-red-500/5 p-3">
            <p className="text-sm text-red-400">{formError}</p>
          </div>
        )}

        {/* FORM ACTIONS */}

        <div className="flex justify-end gap-3 border-t border-slate-800 pt-4">
          <Button type="button" variant="secondary" disabled={disabled} onClick={handleClose}>
            Cancel
          </Button>

          <Button type="submit" loading={disabled} disabled={disabled}>
            {isEditMode ? "Save Changes" : "Create Coupon"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// ============================================
// MODAL LIFECYCLE
// ============================================

export default function CouponFormModal({ open, ...props }: CouponFormModalProps) {
  if (!open) {
    return null;
  }

  return <CouponFormContent key={props.coupon?.couponId ?? "create"} {...props} />;
}
