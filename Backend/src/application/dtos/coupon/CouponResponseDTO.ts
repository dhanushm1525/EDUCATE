import { CouponDiscountType } from "../../../shared/enums/CouponDiscountType";
import { CouponVisibility } from "../../../shared/enums/CouponVisibility";

export interface CouponResponseDTO {
    couponId: string;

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
    remainingUsage: number | null;

    applicableCourseIds: string[];

    startsAt: string;
    expiresAt: string;

    isActive: boolean;

    createdBy: string;

    createdAt: string;
    updatedAt: string;
}