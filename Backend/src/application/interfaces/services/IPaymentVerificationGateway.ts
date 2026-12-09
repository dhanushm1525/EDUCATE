import { RazorpayPayment } from "./IPaymentGateway";

export interface IPaymentVerificationGateway {
    fetchPayment(
        paymentId: string,
    ): Promise<RazorpayPayment>;

    verifyPaymentSignature(
        orderId: string,
        paymentId: string,
        signature: string,
    ): boolean;
}