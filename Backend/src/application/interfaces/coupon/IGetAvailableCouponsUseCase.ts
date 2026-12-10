import { AvailableCouponResponseDTO } from "../../dtos/coupon/AvailableCouponResponseDTO";

export interface IGetAvailableCouponsUseCase {
    execute(
        userId: string,
        courseId: string,
    ): Promise<AvailableCouponResponseDTO[]>;
}