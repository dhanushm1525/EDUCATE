import { RefreshCw } from "lucide-react";

import { Modal } from "../../common/ui/Modal";
import { Button } from "../../common/ui/Button";
import { Select } from "../../common/ui/Select";
import { LoadingState } from "../../common/ui/LoadingState";
import { ErrorState } from "../../common/ui/ErrorState";

import CouponPagination from "./CouponPagination";

import CouponRedemptionTable from "./CouponRedemptionTable";

import {
  useCouponRedemptions,
  type CouponRedemptionFilter,
} from "../../../hooks/useCouponRedemptions";

import type { CouponRecord } from "../../../types/coupon";

interface CouponRedemptionModalProps {
  coupon: CouponRecord;

  onClose: () => void;
}

const statusOptions = [
  {
    label: "All statuses",
    value: "all",
  },
  {
    label: "Reserved",
    value: "reserved",
  },
  {
    label: "Redeemed",
    value: "redeemed",
  },
  {
    label: "Released",
    value: "released",
  },
];

export default function CouponRedemptionModal({ coupon, onClose }: CouponRedemptionModalProps) {
  const {
    redemptions,
    pagination,

    isLoading,
    errorMessage,

    statusFilter,
    changeStatusFilter,

    changePage,
    refresh,
  } = useCouponRedemptions(coupon.couponId);

  return (
    <Modal
      open={true}
      onClose={onClose}
      title="Coupon Redemption History"
      description={`Track usage and reservations for ${coupon.code}.`}
      width="lg"
    >
      <div className="space-y-5">
        {/* FILTERS AND REFRESH */}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Select
            aria-label="Redemption status"
            options={statusOptions}
            value={statusFilter}
            onChange={(event) => changeStatusFilter(event.target.value as CouponRedemptionFilter)}
          />

          <Button type="button" variant="secondary" loading={isLoading} onClick={refresh}>
            <RefreshCw size={15} />
            Refresh
          </Button>
        </div>

        {/* RESERVATION INFORMATION */}

        <div className="rounded-lg border border-slate-800 bg-slate-800/30 p-3">
          <p className="text-xs leading-relaxed text-slate-400">
            Reserved records represent coupon allocations associated with checkout attempts. A
            reservation expiry does not automatically release the allocation.
          </p>
        </div>

        {/* CONTENT */}

        {isLoading ? (
          <LoadingState message="Loading redemption history..." />
        ) : errorMessage ? (
          <ErrorState message={errorMessage} onRetry={refresh} />
        ) : (
          <>
            <CouponRedemptionTable redemptions={redemptions} />

            <CouponPagination
              pagination={pagination}
              itemLabel="redemption records"
              disabled={isLoading}
              onPageChange={changePage}
            />
          </>
        )}

        {/* FOOTER */}

        <div className="flex justify-end border-t border-slate-800 pt-4">
          <Button type="button" variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
}
