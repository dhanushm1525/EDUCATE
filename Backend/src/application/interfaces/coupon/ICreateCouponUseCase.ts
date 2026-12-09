import { CreateCouponDTO } from "../../dtos/coupon/CreateCouponDTO";
import { CouponResponseDTO } from "../../dtos/coupon/CouponResponseDTO";

export interface ICreateCouponUseCase {
    execute(
        adminId: string,
        data: CreateCouponDTO,
    ): Promise<CouponResponseDTO>;
}