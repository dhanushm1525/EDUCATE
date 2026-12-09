import { CouponResponseDTO } from "../../dtos/coupon/CouponResponseDTO";

export interface IGetCouponDetailsUseCase {
  execute(
    couponId: string,
  ): Promise<CouponResponseDTO>;
}