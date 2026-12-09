import { CouponDiscountType } from "../../../shared/enums/CouponDiscountType";

export interface UpdateCouponDTO {
  description?: string;

  discountType?: CouponDiscountType;
  discountValue?: number;

  minPurchaseAmount?: number;
  maxDiscountAmount?: number | null;

  usageLimit?: number | null;
  perUserLimit?: number;

  applicableCourseIds?: string[];

  startsAt?: Date;
  expiresAt?: Date;
}