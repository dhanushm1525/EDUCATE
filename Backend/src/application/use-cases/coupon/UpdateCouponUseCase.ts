import { IUpdateCouponUseCase } from "../../interfaces/coupon/IUpdateCouponUseCase";

import { UpdateCouponDTO } from "../../dtos/coupon/UpdateCouponDTO";
import { CouponResponseDTO } from "../../dtos/coupon/CouponResponseDTO";

import { ICouponRepository } from "../../../domain/repositories/couponRepositories/ICouponRepository";
import { ICourseRepository } from "../../../domain/repositories/courseRepositories/ICourseRepository";

import { CouponUpdateMapper } from "../../mappers/CouponUpdateMapper";
import { CouponResponseMapper } from "../../mappers/CouponResponseMapper";

import { CouponPolicy } from "../../../domain/policies/CouponPolicy";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class UpdateCouponUseCase
    implements IUpdateCouponUseCase {
    constructor(
        private readonly _couponRepository: ICouponRepository,
        private readonly _courseRepository: ICourseRepository,
    ) { }

    async execute(
        couponId: string,
        data: UpdateCouponDTO,
    ): Promise<CouponResponseDTO> {
        const coupon =
            await this._couponRepository.findById(couponId);

        if (!coupon) {
            throw new AppError(
                "Coupon not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        const update =
            CouponUpdateMapper.toUpdateData(data);

        if (Object.keys(update).length === 0) {
            throw new AppError(
                "No coupon changes provided",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const updatedEntity =
            CouponUpdateMapper.toUpdatedEntity(
                coupon,
                update,
            );

        CouponPolicy.validateConfiguration(updatedEntity);

        if (
            data.expiresAt !== undefined &&
            updatedEntity.expiresAt.getTime() <= Date.now()
        ) {
            throw new AppError(
                "Coupon expiry date must be in the future",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            updatedEntity.perUserLimit < coupon.perUserLimit &&
            coupon.usedCount + coupon.reservedCount > 0
        ) {
            throw new AppError(
                "Per-user limit cannot be reduced after coupon allocations exist",
                HttpStatusCode.CONFLICT,
            );
        }

        if (
            data.applicableCourseIds !== undefined &&
            updatedEntity.applicableCourseIds.length > 0
        ) {
            const courses =
                await this._courseRepository.findByIds(
                    updatedEntity.applicableCourseIds,
                );

            const existingCourseIds = new Set(
                courses.map((course) =>
                    course.courseId?.toLowerCase(),
                ),
            );

            const hasInvalidCourse =
                updatedEntity.applicableCourseIds.some(
                    (courseId) =>
                        !existingCourseIds.has(courseId),
                );

            if (hasInvalidCourse) {
                throw new AppError(
                    "One or more applicable courses do not exist",
                    HttpStatusCode.BAD_REQUEST,
                );
            }
        }

        const updatedCoupon =
            await this._couponRepository.update(
                couponId,
                update,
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