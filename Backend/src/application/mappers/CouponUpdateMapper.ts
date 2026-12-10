import { Coupon } from "../../domain/entities/Coupon";

import {
    CouponUpdateData,
} from "../../domain/repositories/couponRepositories/ICouponRepository";

import { UpdateCouponDTO } from "../dtos/coupon/UpdateCouponDTO";

export class CouponUpdateMapper {
    static toUpdateData(
        data: UpdateCouponDTO,
    ): CouponUpdateData {
        const update: CouponUpdateData = {};

        if (data.description !== undefined) {
            update.description = data.description.trim();
        }

        if (data.visibility !== undefined) {
            update.visibility = data.visibility;
        }

        if (data.discountType !== undefined) {
            update.discountType = data.discountType;
        }

        if (data.discountValue !== undefined) {
            update.discountValue = data.discountValue;
        }

        if (data.minPurchaseAmount !== undefined) {
            update.minPurchaseAmount = data.minPurchaseAmount;
        }

        if (data.maxDiscountAmount === null) {
            update.clearMaxDiscountAmount = true;
        } else if (data.maxDiscountAmount !== undefined) {
            update.maxDiscountAmount = data.maxDiscountAmount;
        }

        if (data.usageLimit === null) {
            update.clearUsageLimit = true;
        } else if (data.usageLimit !== undefined) {
            update.usageLimit = data.usageLimit;
        }

        if (data.perUserLimit !== undefined) {
            update.perUserLimit = data.perUserLimit;
        }

        if (data.applicableCourseIds !== undefined) {
            update.applicableCourseIds =
                data.applicableCourseIds.map(
                    (id) => id.toLowerCase(),
                );
        }

        if (data.startsAt !== undefined) {
            update.startsAt = data.startsAt;
        }

        if (data.expiresAt !== undefined) {
            update.expiresAt = data.expiresAt;
        }

        return update;
    }

    static toUpdatedEntity(
        coupon: Coupon,
        data: CouponUpdateData,
    ): Coupon {
        const {
            clearMaxDiscountAmount,
            clearUsageLimit,
            ...changes
        } = data;

        return {
            ...coupon,
            ...changes,

            maxDiscountAmount: clearMaxDiscountAmount
                ? undefined
                : changes.maxDiscountAmount ??
                coupon.maxDiscountAmount,

            usageLimit: clearUsageLimit
                ? undefined
                : changes.usageLimit ??
                coupon.usageLimit,
        };
    }
}