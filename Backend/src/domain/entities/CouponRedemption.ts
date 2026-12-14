import { CouponRedemptionStatus } from "../../shared/enums/CouponRedemptionStatus";

export interface CouponRedemption {
  redemptionId?: string;

  couponId: string;
  userId: string;
  courseId: string;

  paymentId?: string;

  couponCode: string;

  originalAmount: number;
  discountAmount: number;
  finalAmount: number;

  status: CouponRedemptionStatus;

  expiresAt: Date;

  redeemedAt?: Date;
  releasedAt?: Date;

  createdAt: Date;
  updatedAt: Date;
}
