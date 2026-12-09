import { StatusBadge } from "../../common/ui/StatusBadge";

import type { CouponRecord } from "../../../types/coupon";

import { getCouponDisplayStatus } from "../../../utils/coupon";

interface CouponStatusBadgeProps {
  coupon: CouponRecord;
  now: number;
}

export default function CouponStatusBadge({ coupon, now }: CouponStatusBadgeProps) {
  return <StatusBadge status={getCouponDisplayStatus(coupon, now)} />;
}
