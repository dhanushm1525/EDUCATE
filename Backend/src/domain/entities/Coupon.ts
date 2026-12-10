import { CouponDiscountType } from "../../shared/enums/CouponDiscountType";
import { CouponVisibility } from "../../shared/enums/CouponVisibility";

export interface Coupon {
    couponId?: string;

    code: string;
    description?: string;

    visibility: CouponVisibility;

    discountType: CouponDiscountType;
    discountValue: number;

    minPurchaseAmount: number;
    maxDiscountAmount?: number;

    usageLimit?: number;
    perUserLimit: number;

    usedCount: number;
    reservedCount: number;

    version: number;

    applicableCourseIds: string[];

    startsAt: Date;
    expiresAt: Date;

    isActive: boolean;

    createdBy: string;

    createdAt: Date;
    updatedAt: Date;
}