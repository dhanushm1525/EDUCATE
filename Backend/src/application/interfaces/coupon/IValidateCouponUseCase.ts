import { ValidateCouponDTO } from "../../dtos/coupon/ValidateCouponDTO";

import { CouponValidationResponseDTO } from "../../dtos/coupon/CouponValidationResponseDTO";

export interface IValidateCouponUseCase {
    execute(
        userId: string,
        data: ValidateCouponDTO,
    ): Promise<CouponValidationResponseDTO>;
}