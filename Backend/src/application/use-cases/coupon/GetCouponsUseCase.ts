import { IGetCouponsUseCase } from "../../interfaces/coupon/IGetCouponsUseCase";

import { CouponListQueryDTO } from "../../dtos/coupon/CouponListQueryDTO";
import { PaginatedCouponsDTO } from "../../dtos/coupon/PaginatedCouponsDTO";

import { ICouponRepository } from "../../../domain/repositories/couponRepositories/ICouponRepository";

import { CouponResponseMapper } from "../../mappers/CouponResponseMapper";

export class GetCouponsUseCase
    implements IGetCouponsUseCase {
    constructor(
        private readonly _couponRepository: ICouponRepository,
    ) { }

    async execute(
        query: CouponListQueryDTO,
    ): Promise<PaginatedCouponsDTO> {
        const { coupons, total } =
            await this._couponRepository.findAll({
                search: query.search,
                isActive: query.isActive,
                discountType: query.discountType,
                page: query.page,
                limit: query.limit,
            });

        return {
            coupons: CouponResponseMapper.toDTOList(
                coupons,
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