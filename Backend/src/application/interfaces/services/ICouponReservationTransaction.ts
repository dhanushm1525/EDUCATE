import { CouponRedemption } from "../../../domain/entities/CouponRedemption";

export interface ReserveCouponInput {
    couponId: string;
    userId: string;
    courseId: string;

    expectedVersion: number;

    originalAmount: number;
    discountAmount: number;
    finalAmount: number;
}

export interface ICouponReservationTransaction {
    execute(
        input: ReserveCouponInput,
    ): Promise<CouponRedemption>;
}