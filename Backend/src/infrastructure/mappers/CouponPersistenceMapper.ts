import { Types } from "mongoose";

import { Coupon } from "../../domain/entities/Coupon";

import {
    CouponUpdateData,
} from "../../domain/repositories/couponRepositories/ICouponRepository";

import {
    CouponDocument,
} from "../database/models/CouponModel";

import { CouponVisibility } from "../../shared/enums/CouponVisibility";

export class CouponPersistenceMapper {
    static toDomain(document: CouponDocument): Coupon {
        return {
            couponId: document._id.toString(),

            code: document.code,
            description: document.description,

            visibility:
                document.visibility ?? CouponVisibility.PRIVATE,

            discountType: document.discountType,
            discountValue: document.discountValue,

            minPurchaseAmount: document.minPurchaseAmount,
            maxDiscountAmount: document.maxDiscountAmount,

            usageLimit: document.usageLimit,
            perUserLimit: document.perUserLimit,

            usedCount: document.usedCount,
            reservedCount: document.reservedCount,

            version: document.version,

            applicableCourseIds: document.applicableCourseIds.map(
                (id) => id.toString(),
            ),

            startsAt: document.startsAt,
            expiresAt: document.expiresAt,

            isActive: document.isActive,

            createdBy: document.createdBy.toString(),

            createdAt: document.createdAt,
            updatedAt: document.updatedAt,
        };
    }

    static toPersistence(coupon: Coupon) {
        return {
            code: coupon.code,
            description: coupon.description,

            visibility: coupon.visibility,

            discountType: coupon.discountType,
            discountValue: coupon.discountValue,

            minPurchaseAmount: coupon.minPurchaseAmount,
            maxDiscountAmount: coupon.maxDiscountAmount,

            usageLimit: coupon.usageLimit,
            perUserLimit: coupon.perUserLimit,

            usedCount: coupon.usedCount,
            reservedCount: coupon.reservedCount,

            version: coupon.version,

            applicableCourseIds: coupon.applicableCourseIds.map(
                (id) => new Types.ObjectId(id),
            ),

            startsAt: coupon.startsAt,
            expiresAt: coupon.expiresAt,

            isActive: coupon.isActive,

            createdBy: new Types.ObjectId(coupon.createdBy),
        };
    }

    static toPersistenceUpdate(data: CouponUpdateData) {
        const $set: Record<string, unknown> = {};
        const $unset: Record<string, 1> = {};

        if (data.description !== undefined) {
            $set.description = data.description;
        }

        if (data.visibility !== undefined) {
            $set.visibility = data.visibility;
        }

        if (data.discountType !== undefined) {
            $set.discountType = data.discountType;
        }

        if (data.discountValue !== undefined) {
            $set.discountValue = data.discountValue;
        }

        if (data.minPurchaseAmount !== undefined) {
            $set.minPurchaseAmount = data.minPurchaseAmount;
        }

        if (data.clearMaxDiscountAmount) {
            $unset.maxDiscountAmount = 1;
        } else if (data.maxDiscountAmount !== undefined) {
            $set.maxDiscountAmount = data.maxDiscountAmount;
        }

        if (data.clearUsageLimit) {
            $unset.usageLimit = 1;
        } else if (data.usageLimit !== undefined) {
            $set.usageLimit = data.usageLimit;
        }

        if (data.perUserLimit !== undefined) {
            $set.perUserLimit = data.perUserLimit;
        }

        if (data.applicableCourseIds !== undefined) {
            $set.applicableCourseIds =
                data.applicableCourseIds.map(
                    (id) => new Types.ObjectId(id),
                );
        }

        if (data.startsAt !== undefined) {
            $set.startsAt = data.startsAt;
        }

        if (data.expiresAt !== undefined) {
            $set.expiresAt = data.expiresAt;
        }

        if (data.isActive !== undefined) {
            $set.isActive = data.isActive;
        }

        return {
            ...(Object.keys($set).length > 0 ? { $set } : {}),
            ...(Object.keys($unset).length > 0 ? { $unset } : {}),
        };
    }
}