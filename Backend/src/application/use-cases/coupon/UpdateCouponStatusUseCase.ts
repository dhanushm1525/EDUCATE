import { IUpdateCouponStatusUseCase } from "../../interfaces/coupon/IUpdateCouponStatusUseCase";

import { UpdateCouponStatusDTO } from "../../dtos/coupon/UpdateCouponStatusDTO";
import { CouponResponseDTO } from "../../dtos/coupon/CouponResponseDTO";

import { ICouponRepository } from "../../../domain/repositories/couponRepositories/ICouponRepository";

import { CouponResponseMapper } from "../../mappers/CouponResponseMapper";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class UpdateCouponStatusUseCase
    implements IUpdateCouponStatusUseCase {
    constructor(
        private readonly _couponRepository: ICouponRepository,
    ) { }

    async execute(
        couponId: string,
        data: UpdateCouponStatusDTO,
    ): Promise<CouponResponseDTO> {
        const coupon =
            await this._couponRepository.findById(couponId);

        if (!coupon) {
            throw new AppError(
                "Coupon not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        if (coupon.isActive === data.isActive) {
            return CouponResponseMapper.toDTO(coupon);
        }

        if (
            data.isActive &&
            coupon.expiresAt.getTime() <= Date.now()
        ) {
            throw new AppError(
                "Expired coupon cannot be activated. Extend its expiry date first",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const updatedCoupon =
            await this._couponRepository.update(
                couponId,
                {
                    isActive: data.isActive,
                },
                coupon.version,
            );

        if (!updatedCoupon) {
            throw new AppError(
                "Coupon has changed. Please refresh and try again",
                HttpStatusCode.CONFLICT,
            );
        }

        return CouponResponseMapper.toDTO(updatedCoupon);
    }
}