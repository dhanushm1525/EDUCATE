import { CouponDiscountType } from "../../../shared/enums/CouponDiscountType";

export interface CouponListQueryDTO {
    search?: string;

    isActive?: boolean;

    discountType?: CouponDiscountType;

    page: number;
    limit: number;
}