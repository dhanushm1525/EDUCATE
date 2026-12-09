import { CouponRedemption } from "../../domain/entities/CouponRedemption";

import { CouponRedemptionResponseDTO } from "../dtos/coupon/CouponRedemptionResponseDTO";

export class CouponRedemptionResponseMapper {
    static toDTO(
        redemption: CouponRedemption,
    ): CouponRedemptionResponseDTO {
        if (!redemption.redemptionId) {
            throw new Error("Coupon redemption ID is missing");
        }

        return {
            redemptionId: redemption.redemptionId,

            couponId: redemption.couponId,
            userId: redemption.userId,
            courseId: redemption.courseId,

            paymentId: redemption.paymentId,

            couponCode: redemption.couponCode,

            originalAmount: redemption.originalAmount,
            discountAmount: redemption.discountAmount,
            finalAmount: redemption.finalAmount,

            status: redemption.status,

            expiresAt: redemption.expiresAt.toISOString(),

            redeemedAt: redemption.redeemedAt?.toISOString(),

            releasedAt: redemption.releasedAt?.toISOString(),

            createdAt: redemption.createdAt.toISOString(),
            updatedAt: redemption.updatedAt.toISOString(),
        };
    }

    static toDTOList(
        redemptions: CouponRedemption[],
    ): CouponRedemptionResponseDTO[] {
        return redemptions.map((redemption) =>
            this.toDTO(redemption),
        );
    }
}