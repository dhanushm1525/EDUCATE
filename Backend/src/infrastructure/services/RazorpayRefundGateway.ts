import {
    CreateGatewayRefundInput,
    GatewayRefund,
    IPaymentRefundGateway,
} from "../../application/interfaces/services/IPaymentRefundGateway";

import { razorpayRefundResponseSchema } from "../../shared/schema/payment/razorpayRefundResponseSchema";

export class RazorpayRefundGateway
    implements IPaymentRefundGateway {

    private static readonly BASE_URL =
        "https://api.razorpay.com/v1";

    private static readonly REQUEST_TIMEOUT_MS =
        15_000;

    constructor(

        private readonly _keyId: string,

        private readonly _keySecret: string,

    ) { }

    // ============================================
    // CREATE REFUND
    // ============================================

    async createRefund(
        input: CreateGatewayRefundInput,
    ): Promise<GatewayRefund> {

        if (
            !/^[a-fA-F0-9]{24}$/.test(
                input.refundId,
            )
        ) {

            throw new Error(
                "Invalid internal refund identity",
            );
        }

        if (
            !/^pay_[a-zA-Z0-9]+$/.test(
                input.razorpayPaymentId,
            )
        ) {

            throw new Error(
                "Invalid Razorpay payment identity",
            );
        }

        if (
            !Number.isSafeInteger(input.amount) ||
            input.amount <= 0
        ) {

            throw new Error(
                "Invalid refund amount",
            );
        }

        // ============================================
        // STABLE REFUND IDENTITY
        // ============================================

        const receipt =
            `ls_refund_${input.refundId.toLowerCase()}`;

        // ============================================
        // SEND REFUND REQUEST
        // ============================================

        const response =
            await fetch(
                `${RazorpayRefundGateway.BASE_URL}/payments/${input.razorpayPaymentId}/refund`,
                {
                    method: "POST",

                    headers: {

                        Authorization:
                            this.authorizationHeader(),

                        "Content-Type":
                            "application/json",

                        "X-Refund-Idempotency":
                            receipt,
                    },

                    body: JSON.stringify({

                        amount:
                            input.amount,

                        speed:
                            "normal",

                        receipt,
                    }),

                    signal: AbortSignal.timeout(
                        RazorpayRefundGateway.REQUEST_TIMEOUT_MS,
                    ),

                    redirect: "error",
                },
            );

        const refund =
            await this.parseResponse(response);

        // ============================================
        // VALIDATE REFUND RESPONSE
        // ============================================

        if (
            refund.paymentId !==
            input.razorpayPaymentId ||

            refund.amount !==
            input.amount ||

            refund.receipt !==
            receipt
        ) {

            throw new Error(
                "Gateway refund details do not match the request",
            );
        }

        return refund;
    }

    // ============================================
    // FETCH EXISTING REFUND
    // ============================================

    async fetchRefund(
        razorpayRefundId: string,
    ): Promise<GatewayRefund> {

        if (
            !/^rfnd_[a-zA-Z0-9]+$/.test(
                razorpayRefundId,
            )
        ) {

            throw new Error(
                "Invalid Razorpay refund identity",
            );
        }

        const response =
            await fetch(
                `${RazorpayRefundGateway.BASE_URL}/refunds/${razorpayRefundId}`,
                {
                    method: "GET",

                    headers: {

                        Authorization:
                            this.authorizationHeader(),
                    },

                    signal: AbortSignal.timeout(
                        RazorpayRefundGateway.REQUEST_TIMEOUT_MS,
                    ),

                    redirect: "error",
                },
            );

        const refund =
            await this.parseResponse(response);

        if (
            refund.id !== razorpayRefundId
        ) {

            throw new Error(
                "Gateway refund identity does not match",
            );
        }

        return refund;
    }

    // ============================================
    // CREATE AUTHORIZATION HEADER
    // ============================================

    private authorizationHeader(): string {

        const credentials =
            Buffer.from(
                `${this._keyId}:${this._keySecret}`,
            ).toString("base64");

        return `Basic ${credentials}`;
    }

    // ============================================
    // PARSE GATEWAY RESPONSE
    // ============================================

    private async parseResponse(
        response: Response,
    ): Promise<GatewayRefund> {

        if (!response.ok) {

            throw new Error(
                `Razorpay refund request failed with HTTP ${response.status}`,
            );
        }

        const payload: unknown =
            await response.json();

        const result =
            razorpayRefundResponseSchema.safeParse(
                payload,
            );

        if (!result.success) {

            throw new Error(
                "Invalid Razorpay refund response",
            );
        }

        const refund = result.data;

        return {

            id:
                refund.id,

            paymentId:
                refund.payment_id,

            amount:
                refund.amount,

            currency:
                refund.currency,

            receipt:
                refund.receipt,

            status:
                refund.status,
        };
    }
}