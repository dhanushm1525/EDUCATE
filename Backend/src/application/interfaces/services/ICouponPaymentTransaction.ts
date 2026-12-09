import { Payment } from "../../../domain/entities/Payment";

export interface CreateCouponPaymentInput {
    redemptionId: string;

    userId: string;
    courseId: string;

    razorpayOrderId: string;

    amount: number;
    currency: string;
}

export interface ICouponPaymentTransaction {
    execute(
        input: CreateCouponPaymentInput,
    ): Promise<Payment>;
}