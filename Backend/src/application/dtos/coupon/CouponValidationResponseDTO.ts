import { CouponDiscountType } from "../../../shared/enums/CouponDiscountType";

export interface CouponValidationResponseDTO {
    couponId: string;
    couponCode: string;
    courseId: string;

    discountType: CouponDiscountType;
    discountValue: number;

    originalAmount: number;
    discountAmount: number;
    finalAmount: number;

    currency: "INR";
}