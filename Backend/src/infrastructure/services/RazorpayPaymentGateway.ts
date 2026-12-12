import Razorpay from "razorpay";

import {
    createHmac,
    timingSafeEqual,
} from "crypto";

import {
    IPaymentGateway,
    RazorpayOrder,
    RazorpayPayment,
} from "../../application/interfaces/services/IPaymentGateway";

export class RazorpayPaymentGateway
    implements IPaymentGateway {

    constructor(
        private readonly _razorpay: Razorpay,

        private readonly _keySecret: string,

        private readonly _webhookSecret: string,
    ) {}

    async createOrder(
        amount: number,
        currency: string,
        receipt: string,
    ): Promise<RazorpayOrder> {

        const order =
            await this._razorpay.orders.create({
                amount,
                currency,
                receipt,
            });

        return {
            id: order.id,

            amount: Number(order.amount),

            currency: order.currency,

            receipt: order.receipt ?? "",
        };
    }

    async fetchPayment(
        paymentId: string,
    ): Promise<RazorpayPayment> {

        const payment =
            await this._razorpay.payments.fetch(
                paymentId,
            );

        return {
            id: payment.id,

            order_id:
                payment.order_id as string,

            amount:
                Number(payment.amount),

            currency:
                payment.currency,

            status:
                payment.status,
        };
    }

    verifyPaymentSignature(
        orderId: string,
        paymentId: string,
        signature: string,
    ): boolean {

        const expectedSignature =
            createHmac(
                "sha256",
                this._keySecret,
            )
                .update(`${orderId}|${paymentId}`)
                .digest("hex");

        return this._safeCompare(
            expectedSignature,
            signature,
        );
    }

    verifyWebhookSignature(
        payload: string,
        signature: string,
    ): boolean {

        if (!this._webhookSecret) {
            return false;
        }

        const expectedSignature =
            createHmac(
                "sha256",
                this._webhookSecret,
            )
                .update(payload)
                .digest("hex");

        return this._safeCompare(
            expectedSignature,
            signature,
        );
    }

    private _safeCompare(
        expected: string,
        actual: string,
    ): boolean {

        if (
            !/^[a-f0-9]{64}$/i.test(expected) ||

            !/^[a-f0-9]{64}$/i.test(actual)
        ) {

            return false;
        }

        return timingSafeEqual(
            Buffer.from(expected, "hex"),

            Buffer.from(actual, "hex"),
        );
    }
}