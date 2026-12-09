import { ICreateCouponUseCase } from "../../interfaces/coupon/ICreateCouponUseCase";

import { CreateCouponDTO } from "../../dtos/coupon/CreateCouponDTO";
import { CouponResponseDTO } from "../../dtos/coupon/CouponResponseDTO";

import { ICouponRepository } from "../../../domain/repositories/couponRepositories/ICouponRepository";
import { ICourseRepository } from "../../../domain/repositories/courseRepositories/ICourseRepository";

import { CouponCreationMapper } from "../../mappers/CouponCreationMapper";
import { CouponResponseMapper } from "../../mappers/CouponResponseMapper";

import { CouponPolicy } from "../../../domain/policies/CouponPolicy";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class CreateCouponUseCase
    implements ICreateCouponUseCase {
    constructor(
        private readonly _couponRepository: ICouponRepository,
        private readonly _courseRepository: ICourseRepository,
    ) { }

    async execute(
        adminId: string,
        data: CreateCouponDTO,
    ): Promise<CouponResponseDTO> {
        const coupon = CouponCreationMapper.toEntity(
            adminId,
            data,
        );

        CouponPolicy.validateConfiguration(coupon);

        if (coupon.expiresAt.getTime() <= Date.now()) {
            throw new AppError(
                "Coupon expiry date must be in the future",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const existingCoupon =
            await this._couponRepository.findByCode(
                coupon.code,
            );

        if (existingCoupon) {
            throw new AppError(
                "Coupon code already exists",
                HttpStatusCode.CONFLICT,
            );
        }

        if (coupon.applicableCourseIds.length > 0) {
            const courses =
                await this._courseRepository.findByIds(
                    coupon.applicableCourseIds,
                );

            const existingCourseIds = new Set(
                courses.map((course) =>
                    course.courseId?.toLowerCase(),
                ),
            );

            const invalidCourseIds =
                coupon.applicableCourseIds.filter(
                    (courseId) =>
                        !existingCourseIds.has(courseId),
                );

            if (invalidCourseIds.length > 0) {
                throw new AppError(
                    "One or more applicable courses do not exist",
                    HttpStatusCode.BAD_REQUEST,
                );
            }
        }

        const createdCoupon =
            await this._couponRepository.create(coupon);

        return CouponResponseMapper.toDTO(
            createdCoupon,
        );
    }
}