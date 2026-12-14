import { CouponRedemptionListQueryDTO } from "../../dtos/coupon/CouponRedemptionListQueryDTO";
import { PaginatedCouponRedemptionsDTO } from "../../dtos/coupon/PaginatedCouponRedemptionsDTO";

export interface IGetCouponRedemptionsUseCase {
  execute(
    couponId: string,
    query: CouponRedemptionListQueryDTO,
  ): Promise<PaginatedCouponRedemptionsDTO>;
}
