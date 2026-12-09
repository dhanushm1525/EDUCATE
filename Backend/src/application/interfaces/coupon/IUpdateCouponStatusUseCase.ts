import { UpdateCouponStatusDTO } from "../../dtos/coupon/UpdateCouponStatusDTO";
import { CouponResponseDTO } from "../../dtos/coupon/CouponResponseDTO";

export interface IUpdateCouponStatusUseCase {
  execute(
    couponId: string,
    data: UpdateCouponStatusDTO,
  ): Promise<CouponResponseDTO>;
}