import { Coupon } from "../../domain/entities/Coupon";

import { CouponResponseDTO } from "../dtos/coupon/CouponResponseDTO";

export class CouponResponseMapper {
    static toDTO(coupon: Coupon): CouponResponseDTO {
        if (!coupon.couponId) {
            throw new Error("Coupon ID is missing");
        }

        const remainingUsage =
            coupon.usageLimit === undefined
                ? null
                : Math.max(
                    0,
                    coupon.usageLimit -
                    coupon.usedCount -
                    coupon.reservedCount,
                );

        return {
            couponId: coupon.couponId,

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
            remainingUsage,

            applicableCourseIds: [
                ...coupon.applicableCourseIds,
            ],

            startsAt: coupon.startsAt.toISOString(),
            expiresAt: coupon.expiresAt.toISOString(),

            isActive: coupon.isActive,

            createdBy: coupon.createdBy,

            createdAt: coupon.createdAt.toISOString(),
            updatedAt: coupon.updatedAt.toISOString(),
        };
    }

    static toDTOList(
        coupons: Coupon[],
    ): CouponResponseDTO[] {
        return coupons.map((coupon) =>
            this.toDTO(coupon),
        );
    }
}