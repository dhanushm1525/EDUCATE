import { Power, AlertTriangle } from "lucide-react";

import { Modal } from "../../common/ui/Modal";
import { Button } from "../../common/ui/Button";

import type { CouponRecord } from "../../../types/coupon";

interface CouponStatusModalProps {
  coupon: CouponRecord;

  processing: boolean;

  onClose: () => void;

  onConfirm: () => void;
}

export default function CouponStatusModal({
  coupon,
  processing,
  onClose,
  onConfirm,
}: CouponStatusModalProps) {
  const isDeactivating = coupon.isActive;

  const action = isDeactivating ? "Disable" : "Enable";

  const handleClose = (): void => {
    if (processing) {
      return;
    }

    onClose();
  };

  return (
    <Modal
      open={true}
      onClose={handleClose}
      title={`${action} Coupon`}
      description={`Manage the availability of ${coupon.code}.`}
      width="sm"
    >
      <div className="space-y-5">
        {/* Confirmation message */}

        <div className="flex items-start gap-3">
          <div
            className={`rounded-lg p-3 ${
              isDeactivating
                ? "bg-amber-500/10 text-amber-400"
                : "bg-emerald-500/10 text-emerald-400"
            }`}
          >
            {isDeactivating ? <AlertTriangle size={24} /> : <Power size={24} />}
          </div>

          <div>
            <p className="text-sm leading-relaxed text-slate-300">
              Are you sure you want to {action.toLowerCase()} the coupon{" "}
              <span className="font-semibold text-white">{coupon.code}</span>?
            </p>

            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              {isDeactivating
                ? "Learners will no longer be able to apply this coupon to new checkout attempts."
                : "Eligible learners will be able to apply this coupon during its configured validity period, subject to usage restrictions."}
            </p>
          </div>
        </div>

        {/* Existing reservations */}

        {isDeactivating && (
          <div className="rounded-lg border border-slate-800 bg-slate-800/30 p-3">
            <p className="text-xs leading-relaxed text-slate-400">
              Existing payment reservations and completed redemptions will not be cancelled by this
              action.
            </p>
          </div>
        )}

        {/* Actions */}

        <div className="flex justify-end gap-3 border-t border-slate-800 pt-4">
          <Button type="button" variant="secondary" disabled={processing} onClick={handleClose}>
            Cancel
          </Button>

          <Button
            type="button"
            variant={isDeactivating ? "danger" : "primary"}
            loading={processing}
            disabled={processing}
            onClick={onConfirm}
          >
            <Power size={16} />
            {action} Coupon
          </Button>
        </div>
      </div>
    </Modal>
  );
}
