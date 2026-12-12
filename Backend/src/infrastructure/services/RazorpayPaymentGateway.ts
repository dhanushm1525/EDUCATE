import Razorpay from "razorpay";

import {
    createHmac,
    timingSafeEqual,
} from "crypto";

import type {
    Orders,
} from "razorpay/dist/types/orders";

import type {
    Payments,
} from "razorpay/dist/types/payments";

import {
    IPaymentGateway,
    RazorpayOrder,
    RazorpayPayment,
} from "../../application/interfaces/services/IPaymentGateway";

import {
    RazorpayReconciliationOrder,
    RazorpayReconciliationPayment,
    RazorpayOrderSearchResult,
} from "../../application/interfaces/services/IPaymentReconciliationGateway";

export class RazorpayPaymentGateway
    implements IPaymentGateway {

    private static readonly ORDER_SEARCH_LIMIT = 100;

    constructor(
        private readonly _razorpay: Razorpay,

        private readonly _keySecret: string,

        private readonly _webhookSecret: string,
    ) {}

    // ============================================
    // CREATE ORDER
    // ============================================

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

    // ============================================
    // FETCH PAYMENT
    // ============================================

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

    // ============================================
    // FETCH ORDER
    // ============================================

    async fetchOrder(
        orderId: string,
    ): Promise<RazorpayReconciliationOrder> {

        this.validateOrderId(orderId);

        const order =
            await this._razorpay.orders.fetch(
                orderId,
            );

        const mappedOrder =
            this.mapReconciliationOrder(order);

        if (mappedOrder.id !== orderId) {

            throw new Error(
                "Gateway returned an unexpected order identifier",
            );
        }

        return mappedOrder;
    }

    // ============================================
    // FIND ORDERS BY RECEIPT
    // ============================================

    async findOrdersByReceipt(
        receipt: string,
    ): Promise<RazorpayOrderSearchResult> {

        if (
            typeof receipt !== "string" ||

            receipt.length === 0 ||

            receipt.length > 40 ||

            receipt.trim() !== receipt
        ) {

            throw new Error(
                "Invalid gateway order receipt",
            );
        }

        const response =
            await this._razorpay.orders.all({

                receipt,

                count:
                    RazorpayPaymentGateway
                        .ORDER_SEARCH_LIMIT,

                skip: 0,
            });

        if (
            !Array.isArray(response.items) ||

            !Number.isSafeInteger(response.count) ||

            response.count < 0
        ) {

            throw new Error(
                "Invalid gateway order collection",
            );
        }

        const orders =
            response.items.map(
                (order) =>
                    this.mapReconciliationOrder(
                        order,
                    ),
            );

        const seenOrderIds =
            new Set<string>();

        for (const order of orders) {

            if (order.receipt !== receipt) {

                throw new Error(
                    "Gateway returned an unexpected order receipt",
                );
            }

            if (seenOrderIds.has(order.id)) {

                throw new Error(
                    "Gateway returned duplicate order identifiers",
                );
            }

            seenOrderIds.add(order.id);
        }

        return {

            orders,

            potentiallyTruncated:
                response.items.length >=
                    RazorpayPaymentGateway
                        .ORDER_SEARCH_LIMIT ||

                response.count >
                    response.items.length,
        };
    }

    // ============================================
    // FETCH ORDER PAYMENTS
    // ============================================

    async fetchOrderPayments(
        orderId: string,
    ): Promise<RazorpayReconciliationPayment[]> {

        this.validateOrderId(orderId);

        const response =
            await this._razorpay.orders
                .fetchPayments(orderId);

        if (
            !Array.isArray(response.items) ||

            !Number.isSafeInteger(response.count) ||

            response.count !== response.items.length
        ) {

            throw new Error(
                "Invalid or incomplete gateway payment collection",
            );
        }

        const payments =
            response.items.map(
                (payment) =>
                    this.mapReconciliationPayment(
                        payment,
                    ),
            );

        const seenPaymentIds =
            new Set<string>();

        for (const payment of payments) {

            if (payment.order_id !== orderId) {

                throw new Error(
                    "Gateway payment belongs to a different order",
                );
            }

            if (seenPaymentIds.has(payment.id)) {

                throw new Error(
                    "Gateway returned duplicate payment identifiers",
                );
            }

            seenPaymentIds.add(payment.id);
        }

        return payments;
    }

    // ============================================
    // RECONCILIATION ORDER MAPPER
    // ============================================

    private mapReconciliationOrder(
        order: Orders.RazorpayOrder,
    ): RazorpayReconciliationOrder {

        this.validateOrderId(order.id);

        const amount =
            this.parseGatewayAmount(
                order.amount,
            );

        const amountPaid =
            this.parseGatewayAmount(
                order.amount_paid,
            );

        const amountDue =
            this.parseGatewayAmount(
                order.amount_due,
            );

        if (
            amount <= 0 ||

            amountPaid > amount ||

            amountDue > amount ||

            amountPaid + amountDue !== amount
        ) {

            throw new Error(
                "Invalid gateway order amounts",
            );
        }

        if (
            typeof order.currency !== "string" ||

            order.currency.length === 0 ||

            typeof order.status !== "string" ||

            order.status.length === 0
        ) {

            throw new Error(
                "Invalid gateway order details",
            );
        }

        return {

            id: order.id,

            amount,

            currency: order.currency,

            receipt: order.receipt ?? "",

            status: order.status,

            amountPaid,

            amountDue,
        };
    }

    // ============================================
    // RECONCILIATION PAYMENT MAPPER
    // ============================================

    private mapReconciliationPayment(
        payment: Payments.RazorpayPayment,
    ): RazorpayReconciliationPayment {

        if (
            typeof payment.id !== "string" ||

            !/^pay_[a-zA-Z0-9]+$/.test(payment.id)
        ) {

            throw new Error(
                "Invalid gateway payment identifier",
            );
        }

        this.validateOrderId(
            payment.order_id,
        );

        const amount =
            this.parseGatewayAmount(
                payment.amount,
            );

        const amountRefunded =
            payment.amount_refunded === undefined ||
            payment.amount_refunded === null

                ? null

                : this.parseGatewayAmount(
                    payment.amount_refunded,
                );

        if (
            amount <= 0 ||

            (
                amountRefunded !== null &&

                amountRefunded > amount
            )
        ) {

            throw new Error(
                "Invalid gateway payment amounts",
            );
        }

        if (
            typeof payment.captured !== "boolean" ||

            typeof payment.status !== "string" ||

            payment.status.length === 0 ||

            typeof payment.currency !== "string" ||

            payment.currency.length === 0
        ) {

            throw new Error(
                "Invalid gateway payment details",
            );
        }

        const refundStatus =
            payment.refund_status === "null" ||

            payment.refund_status === undefined ||

            payment.refund_status === null

                ? null

                : payment.refund_status;

        return {

            id: payment.id,

            order_id: payment.order_id,

            amount,

            currency: payment.currency,

            status: payment.status,

            captured: payment.captured,

            amountRefunded,

            refundStatus,
        };
    }

    // ============================================
    // VALIDATE ORDER IDENTIFIER
    // ============================================

    private validateOrderId(
        orderId: string,
    ): void {

        if (
            typeof orderId !== "string" ||

            !/^order_[a-zA-Z0-9]+$/.test(orderId)
        ) {

            throw new Error(
                "Invalid gateway order identifier",
            );
        }
    }

    // ============================================
    // PARSE MONETARY AMOUNT
    // ============================================

    private parseGatewayAmount(
        value: unknown,
    ): number {

        if (
            typeof value !== "number" &&

            (
                typeof value !== "string" ||

                !/^\d+$/.test(value)
            )
        ) {

            throw new Error(
                "Invalid gateway monetary amount",
            );
        }

        const amount = Number(value);

        if (
            !Number.isSafeInteger(amount) ||

            amount < 0
        ) {

            throw new Error(
                "Invalid gateway monetary amount",
            );
        }

        return amount;
    }

    // ============================================
    // VERIFY PAYMENT SIGNATURE
    // ============================================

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

    // ============================================
    // VERIFY WEBHOOK SIGNATURE
    // ============================================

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