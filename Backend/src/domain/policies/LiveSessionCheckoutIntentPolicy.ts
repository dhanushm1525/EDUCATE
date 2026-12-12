import { LiveSessionCheckoutIntent } from "../entities/LiveSessionCheckoutIntent";

import { LiveSessionCheckoutIntentStatus } from "../../shared/enums/LiveSessionCheckoutIntentStatus";

import { LiveSessionPolicy } from "./LiveSessionPolicy";

export class LiveSessionCheckoutIntentPolicy {
    private static readonly UUID_V4_PATTERN =
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    static validateReservationAttemptId(
        reservationAttemptId: string,
    ): void {
        if (
            typeof reservationAttemptId !== "string" ||
            !this.UUID_V4_PATTERN.test(reservationAttemptId)
        ) {
            throw new Error(
                "Invalid reservation attempt identity",
            );
        }
    }

    static validatePricing(
        amount: number,
        currency: string,
    ): void {
        LiveSessionPolicy.validatePrice(amount);

        if (currency !== "INR") {
            throw new Error(
                "Unsupported checkout currency",
            );
        }
    }

    static generateReceipt(
        reservationAttemptId: string,
    ): string {
        this.validateReservationAttemptId(
            reservationAttemptId,
        );

        return `ls_${reservationAttemptId.toLowerCase()}`;
    }

    static validateReceipt(
        receipt: string,
        reservationAttemptId: string,
    ): void {
        const expectedReceipt =
            this.generateReceipt(reservationAttemptId);

        if (receipt !== expectedReceipt) {
            throw new Error(
                "Checkout receipt does not match reservation attempt",
            );
        }
    }

    static isReservationExpired(
        intent: LiveSessionCheckoutIntent,
        now: Date = new Date(),
    ): boolean {
        const expiry =
            intent.reservationExpiresAt.getTime();

        if (!Number.isFinite(expiry)) {
            throw new Error(
                "Invalid reservation expiration time",
            );
        }

        return expiry <= now.getTime();
    }

    static canStartGatewayRequest(
        intent: LiveSessionCheckoutIntent,
        now: Date = new Date(),
    ): boolean {
        return (
            intent.status ===
            LiveSessionCheckoutIntentStatus.CLAIMED &&

            intent.gatewayRequestStartedAt === undefined &&

            intent.razorpayOrderId === undefined &&

            intent.paymentId === undefined &&

            !this.isReservationExpired(intent, now)
        );
    }

    static requiresReconciliation(
        intent: LiveSessionCheckoutIntent,
    ): boolean {
        return (
            intent.status ===
            LiveSessionCheckoutIntentStatus.CREATING ||

            intent.status ===
            LiveSessionCheckoutIntentStatus.RECONCILIATION_REQUIRED
        );
    }

    static blocksReservationRenewal(
        intent: LiveSessionCheckoutIntent,
    ): boolean {
        return (
            intent.status !==
            LiveSessionCheckoutIntentStatus.FAILED
        );
    }

    static canReuseOrder(
        intent: LiveSessionCheckoutIntent,
        now: Date = new Date(),
    ): boolean {
        return (
            intent.status ===
            LiveSessionCheckoutIntentStatus.ORDER_CREATED &&

            typeof intent.razorpayOrderId === "string" &&

            intent.razorpayOrderId.length > 0 &&

            typeof intent.paymentId === "string" &&

            intent.paymentId.length > 0 &&

            !this.isReservationExpired(intent, now)
        );
    }

    static canFailBeforeGatewayRequest(
        intent: LiveSessionCheckoutIntent,
    ): boolean {
        return (
            intent.status ===
            LiveSessionCheckoutIntentStatus.CLAIMED &&

            intent.gatewayRequestStartedAt === undefined &&

            intent.razorpayOrderId === undefined &&

            intent.paymentId === undefined
        );
    }
}