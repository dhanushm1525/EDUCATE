import { RazorpayOrder } from "./IPaymentGateway";

export interface IPaymentOrderGateway {
    createOrder(
        amount: number,
        currency: string,
        receipt: string,
    ): Promise<RazorpayOrder>;
}