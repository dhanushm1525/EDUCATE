import { CouponDiscountType } from "../../../shared/enums/CouponDiscountType";

export interface CouponResponseDTO {
    couponId: string;

    code: string;
    description?: string;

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