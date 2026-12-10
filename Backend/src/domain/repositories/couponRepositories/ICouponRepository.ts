import { Coupon } from "../../entities/Coupon";
import { CouponDiscountType } from "../../../shared/enums/CouponDiscountType";

export interface CouponSearchCriteria {
    search?: string;
    isActive?: boolean;
    discountType?: CouponDiscountType;

    page: number;
    limit: number;
}

export interface CouponPagination {
    coupons: Coupon[];
    total: number;
}

export interface PublicCouponSearchCriteria {
    courseId: string;
    purchaseAmount: number;
    now: Date;
}

export type CouponUpdateData = Partial<
    Pick<
        Coupon,
        | "description"
        | "visibility"
        | "discountType"
        | "discountValue"
        | "minPurchaseAmount"
        | "maxDiscountAmount"
        | "usageLimit"
        | "perUserLimit"
        | "applicableCourseIds"
        | "startsAt"
        | "expiresAt"
        | "isActive"
    >
> & {
    clearMaxDiscountAmount?: boolean;
    clearUsageLimit?: boolean;
};

export interface ICouponRepository {
    create(coupon: Coupon): Promise<Coupon>;

    findById(couponId: string): Promise<Coupon | null>;

    findByCode(code: string): Promise<Coupon | null>;

    findAll(
        criteria: CouponSearchCriteria,
    ): Promise<CouponPagination>;

    findPublicCandidates(
        criteria: PublicCouponSearchCriteria,
    ): Promise<Coupon[]>;

    update(
        couponId: string,
        data: CouponUpdateData,
        expectedVersion: number,
    ): Promise<Coupon | null>;
}