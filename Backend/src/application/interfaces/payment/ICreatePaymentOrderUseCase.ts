import { Payment } from "../../../domain/entities/Payment";

export interface CreatePaymentOrderResult {
    payment: Payment;
    razorpayOrderId: string;
    razorpayKeyId: string;
    amount: number;
    currency: string;
}

export interface ICreatePaymentOrderUseCase {
    execute(
        userId: string,
        courseId: string,
        couponCode?: string,
    ): Promise<CreatePaymentOrderResult>;
}