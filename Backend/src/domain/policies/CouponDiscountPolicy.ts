import { Coupon } from "../entities/Coupon";
import { CouponDiscountType } from "../../shared/enums/CouponDiscountType";
import { AppError } from "../../shared/errors/AppError";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

import { CouponPolicy } from "./CouponPolicy";

export interface CouponDiscountResult {
    originalAmount: number;
    discountAmount: number;
    finalAmount: number;
}

export class CouponDiscountPolicy {
    static calculate(
        coupon: Coupon,
        purchaseAmount: number,
    ): CouponDiscountResult {
        if (
            !Number.isSafeInteger(purchaseAmount) ||
            purchaseAmount <= 0
        ) {
            throw new AppError(
                "Invalid purchase amount",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        CouponPolicy.validateDiscount(
            coupon.discountType,
            coupon.discountValue,
            coupon.maxDiscountAmount,
        );

        let discountAmount: number;

        switch (coupon.discountType) {
            case CouponDiscountType.PERCENTAGE: {
                const wholeHundreds = Math.floor(purchaseAmount / 100);
                const remainder = purchaseAmount % 100;

                discountAmount =
                    wholeHundreds * coupon.discountValue +
                    Math.floor(
                        (remainder * coupon.discountValue) / 100,
                    );

                if (coupon.maxDiscountAmount !== undefined) {
                    discountAmount = Math.min(
                        discountAmount,
                        coupon.maxDiscountAmount,
                    );
                }

                break;
            }

            case CouponDiscountType.FIXED: {
                discountAmount = coupon.discountValue;
                break;
            }

            default: {
                throw new AppError(
                    "Invalid coupon discount type",
                    HttpStatusCode.BAD_REQUEST,
                );
            }
        }

        discountAmount = Math.min(
            discountAmount,
            purchaseAmount,
        );

        const finalAmount = purchaseAmount - discountAmount;

        return {
            originalAmount: purchaseAmount,
            discountAmount,
            finalAmount,
        };
    }
}