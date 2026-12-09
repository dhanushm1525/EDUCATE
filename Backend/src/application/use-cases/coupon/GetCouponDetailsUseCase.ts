import { IGetCouponDetailsUseCase } from "../../interfaces/coupon/IGetCouponDetailsUseCase";

import { CouponResponseDTO } from "../../dtos/coupon/CouponResponseDTO";

import { ICouponRepository } from "../../../domain/repositories/couponRepositories/ICouponRepository";

import { CouponResponseMapper } from "../../mappers/CouponResponseMapper";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetCouponDetailsUseCase
    implements IGetCouponDetailsUseCase {
    constructor(
        private readonly _couponRepository: ICouponRepository,
    ) { }

    async execute(
        couponId: string,
    ): Promise<CouponResponseDTO> {
        const coupon =
            await this._couponRepository.findById(
                couponId,
            );

        if (!coupon) {
            throw new AppError(
                "Coupon not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        return CouponResponseMapper.toDTO(coupon);
    }
}