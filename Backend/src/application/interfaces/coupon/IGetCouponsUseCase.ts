import { CouponListQueryDTO } from "../../dtos/coupon/CouponListQueryDTO";
import { PaginatedCouponsDTO } from "../../dtos/coupon/PaginatedCouponsDTO";

export interface IGetCouponsUseCase {
  execute(
    query: CouponListQueryDTO,
  ): Promise<PaginatedCouponsDTO>;
}