import { UpdateCouponDTO } from "../../dtos/coupon/UpdateCouponDTO";
import { CouponResponseDTO } from "../../dtos/coupon/CouponResponseDTO";

export interface IUpdateCouponUseCase {
    execute(
        couponId: string,
        data: UpdateCouponDTO,
    ): Promise<CouponResponseDTO>;
}