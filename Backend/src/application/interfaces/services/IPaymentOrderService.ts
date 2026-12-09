import { Payment } from "../../../domain/entities/Payment";

import {
    PreparedCouponCheckout,
} from "./ICouponCheckoutService";

export interface CreatePaymentOrderInput {
    userId: string;
    courseId: string;
    checkout: PreparedCouponCheckout;
    receipt: string;
}

export interface CreatedPaymentOrder {
    payment: Payment;
    razorpayOrderId: string;
    amount: number;
    currency: string;
}

export interface IPaymentOrderService {
    create(
        input: CreatePaymentOrderInput,
    ): Promise<CreatedPaymentOrder>;
}