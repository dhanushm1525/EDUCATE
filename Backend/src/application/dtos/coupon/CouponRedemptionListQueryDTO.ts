import { CouponRedemptionStatus } from "../../../shared/enums/CouponRedemptionStatus";

export interface CouponRedemptionListQueryDTO {
  userId?: string;

  status?: CouponRedemptionStatus;

  page: number;
  limit: number;
}
