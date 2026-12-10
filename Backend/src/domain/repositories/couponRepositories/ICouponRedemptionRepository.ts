import { CouponRedemption } from "../../entities/CouponRedemption";
import { CouponRedemptionStatus } from "../../../shared/enums/CouponRedemptionStatus";

export interface CouponRedemptionSearchCriteria {
    couponId: string;
    userId?: string;
    status?: CouponRedemptionStatus;

    page: number;
    limit: number;
}

export interface CouponRedemptionPagination {
    redemptions: CouponRedemption[];
    total: number;
}

export interface CouponUserUsage {
    couponId: string;
    usageCount: number;
}

export interface ICouponRedemptionRepository {
    findById(
        redemptionId: string,
    ): Promise<CouponRedemption | null>;

    findByPaymentId(
        paymentId: string,
    ): Promise<CouponRedemption | null>;

    countActiveUsageByUser(
        couponId: string,
        userId: string,
    ): Promise<number>;

    countActiveUsageByUserForCoupons(
        couponIds: string[],
        userId: string,
    ): Promise<CouponUserUsage[]>;

    findAll(
        criteria: CouponRedemptionSearchCriteria,
    ): Promise<CouponRedemptionPagination>;

    findExpiredReservations(
        now: Date,
        limit: number,
    ): Promise<CouponRedemption[]>;
}