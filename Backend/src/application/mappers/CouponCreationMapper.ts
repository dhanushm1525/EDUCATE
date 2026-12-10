import { Coupon } from "../../domain/entities/Coupon";
import { CouponPolicy } from "../../domain/policies/CouponPolicy";
import { CouponVisibility } from "../../shared/enums/CouponVisibility";

import { CreateCouponDTO } from "../dtos/coupon/CreateCouponDTO";

export class CouponCreationMapper {
    static toEntity(
        adminId: string,
        data: CreateCouponDTO,
    ): Coupon {
        const now = new Date();

        return {
            code: CouponPolicy.normalizeCode(data.code),

            description: data.description?.trim(),

            visibility:
                data.visibility ?? CouponVisibility.PRIVATE,

            discountType: data.discountType,
            discountValue: data.discountValue,

            minPurchaseAmount: data.minPurchaseAmount ?? 0,
            maxDiscountAmount: data.maxDiscountAmount,

            usageLimit: data.usageLimit,
            perUserLimit: data.perUserLimit ?? 1,

            usedCount: 0,
            reservedCount: 0,

            version: 0,

            applicableCourseIds:
                data.applicableCourseIds?.map(
                    (id) => id.toLowerCase(),
                ) ?? [],

            startsAt: data.startsAt,
            expiresAt: data.expiresAt,

            isActive: data.isActive ?? true,

            createdBy: adminId,

            createdAt: now,
            updatedAt: now,
        };
    }
}