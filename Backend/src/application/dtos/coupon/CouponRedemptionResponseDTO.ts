import { CouponRedemptionStatus } from "../../../shared/enums/CouponRedemptionStatus";

export interface CouponRedemptionResponseDTO {
    redemptionId: string;

    couponId: string;
    userId: string;
    courseId: string;

    paymentId?: string;

    couponCode: string;

    originalAmount: number;
    discountAmount: number;
    finalAmount: number;

    status: CouponRedemptionStatus;

    expiresAt: string;

    redeemedAt?: string;
    releasedAt?: string;

    createdAt: string;
    updatedAt: string;
}