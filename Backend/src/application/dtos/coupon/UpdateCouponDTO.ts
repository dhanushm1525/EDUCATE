import { CouponDiscountType } from "../../../shared/enums/CouponDiscountType";
import { CouponVisibility } from "../../../shared/enums/CouponVisibility";

export interface UpdateCouponDTO {
    description?: string;

    visibility?: CouponVisibility;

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