import { IGetCouponRedemptionsUseCase } from "../../interfaces/coupon/IGetCouponRedemptionsUseCase";

import { CouponRedemptionListQueryDTO } from "../../dtos/coupon/CouponRedemptionListQueryDTO";
import { PaginatedCouponRedemptionsDTO } from "../../dtos/coupon/PaginatedCouponRedemptionsDTO";

import { ICouponRepository } from "../../../domain/repositories/couponRepositories/ICouponRepository";
import { ICouponRedemptionRepository } from "../../../domain/repositories/couponRepositories/ICouponRedemptionRepository";

import { CouponRedemptionResponseMapper } from "../../mappers/CouponRedemptionResponseMapper";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetCouponRedemptionsUseCase
    implements IGetCouponRedemptionsUseCase {
    constructor(
        private readonly _couponRepository: ICouponRepository,
        private readonly _couponRedemptionRepository:
            ICouponRedemptionRepository,
    ) { }

    async execute(
        couponId: string,
        query: CouponRedemptionListQueryDTO,
    ): Promise<PaginatedCouponRedemptionsDTO> {
        const coupon =
            await this._couponRepository.findById(couponId);

        if (!coupon) {
            throw new AppError(
                "Coupon not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        const { redemptions, total } =
            await this._couponRedemptionRepository.findAll({
                couponId,
                userId: query.userId,
                status: query.status,
                page: query.page,
                limit: query.limit,
            });

        return {
            redemptions:
                CouponRedemptionResponseMapper.toDTOList(
                    redemptions,
                ),

            pagination: {
                page: query.page,
                limit: query.limit,
                total,
                totalPages: Math.ceil(
                    total / query.limit,
                ),
            },
        };
    }
}