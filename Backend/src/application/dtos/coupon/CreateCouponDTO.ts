import { CouponDiscountType } from "../../../shared/enums/CouponDiscountType";

export interface CreateCouponDTO {
    code: string;
    description?: string;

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