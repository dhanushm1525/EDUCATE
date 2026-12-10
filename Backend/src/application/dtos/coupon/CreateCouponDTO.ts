import { CouponDiscountType } from "../../../shared/enums/CouponDiscountType";
import { CouponVisibility } from "../../../shared/enums/CouponVisibility";

export interface CreateCouponDTO {
    code: string;
    description?: string;

    visibility?: CouponVisibility;

    discountType: CouponDiscountType;
    discountValue: number;

    minPurchaseAmount?: number;
    maxDiscountAmount?: number;

    usageLimit?: number;
    perUserLimit?: number;

    applicableCourseIds?: string[];

    startsAt: Date;
    expiresAt: Date;

    isActive?: boolean;
}