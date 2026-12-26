import { StudentWalletRecharge } from "../entities/StudentWalletRecharge";

import { StudentWalletRechargeStatus } from "../../shared/enums/StudentWalletRechargeStatus";

import { PaymentAmountPolicy } from "./PaymentAmountPolicy";

import { AppError } from "../../shared/errors/AppError";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

// ============================================
// RECHARGE ORDER EVIDENCE
// ============================================

export interface StudentWalletRechargeOrderEvidence {
    id: string;

    amount: number;

    currency: string;

    receipt: string;
}

// ============================================
// RECHARGE PAYMENT EVIDENCE
// ============================================

export interface StudentWalletRechargePaymentEvidence {
    id: string;

    orderId: string;

    amount: number;

    currency: string;

    status: string;
}

export class StudentWalletRechargePolicy {
    // ============================================
    // RECHARGE LIMITS IN PAISE
    // ============================================

    static readonly MIN_RECHARGE_AMOUNT = 100;

    static readonly MAX_RECHARGE_AMOUNT = 1_000_000;

    // ============================================
    // VALIDATE RECHARGE AMOUNT
    // ============================================

    static validateAmount(amount: number): void {
        PaymentAmountPolicy.validatePayableAmount(
            amount,
        );

        if (
            amount >
            this.MAX_RECHARGE_AMOUNT
        ) {
            throw new AppError(
                "Recharge amount cannot exceed ₹10,000",

                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    // ============================================
    // VALIDATE IDEMPOTENCY REQUEST ID
    // ============================================

    static validateRequestId(
        requestId: string,
    ): void {
        const uuidPattern =
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

        if (
            typeof requestId !== "string" ||
            !uuidPattern.test(requestId)
        ) {
            throw new AppError(
                "Invalid wallet recharge request ID",

                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    // ============================================
    // VALIDATE RAZORPAY ORDER
    // ============================================

    static validateOrder(
        recharge: StudentWalletRecharge,

        order: StudentWalletRechargeOrderEvidence,
    ): void {
        if (
            typeof order.id !== "string" ||
            order.id.trim().length === 0 ||
            order.id.length > 200 ||
            order.amount !== recharge.amount ||
            order.currency !== recharge.currency ||
            order.receipt !== recharge.receipt
        ) {
            throw new AppError(
                "Payment gateway order does not match wallet recharge",

                HttpStatusCode.CONFLICT,
            );
        }

        if (
            recharge.razorpayOrderId &&
            recharge.razorpayOrderId !== order.id
        ) {
            throw new AppError(
                "Recharge is already associated with another payment order",

                HttpStatusCode.CONFLICT,
            );
        }
    }

    // ============================================
    // VALIDATE PAYMENT ELIGIBILITY
    // ============================================

    static validatePaymentState(
        recharge: StudentWalletRecharge,
    ): void {
        const allowedStatuses =
            new Set<StudentWalletRechargeStatus>([
                StudentWalletRechargeStatus.ORDER_CREATED,

                StudentWalletRechargeStatus.RECONCILIATION_REQUIRED,

                StudentWalletRechargeStatus.CREDITED,
            ]);

        if (
            !allowedStatuses.has(recharge.status) ||
            !recharge.razorpayOrderId
        ) {
            throw new AppError(
                "Recharge is not eligible for payment verification",

                HttpStatusCode.CONFLICT,
            );
        }
    }

    // ============================================
    // VALIDATE CAPTURED PAYMENT
    // ============================================

    static validatePayment(
        recharge: StudentWalletRecharge,

        payment: StudentWalletRechargePaymentEvidence,
    ): void {
        this.validatePaymentState(recharge);

        if (
            typeof payment.id !== "string" ||
            payment.id.trim().length === 0 ||
            payment.id.length > 200
        ) {
            throw new AppError(
                "Invalid recharge payment ID",

                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            payment.orderId !==
            recharge.razorpayOrderId
        ) {
            throw new AppError(
                "Payment order does not match wallet recharge",

                HttpStatusCode.CONFLICT,
            );
        }

        if (
            !Number.isSafeInteger(recharge.amount) ||
            recharge.amount <= 0 ||
            payment.amount !== recharge.amount
        ) {
            throw new AppError(
                "Payment amount does not match wallet recharge",

                HttpStatusCode.CONFLICT,
            );
        }

        if (
            recharge.currency !== "INR" ||
            payment.currency !== recharge.currency
        ) {
            throw new AppError(
                "Payment currency does not match wallet recharge",

                HttpStatusCode.CONFLICT,
            );
        }

        if (payment.status !== "captured") {
            throw new AppError(
                "Recharge payment has not been captured",

                HttpStatusCode.CONFLICT,
            );
        }

        if (
            recharge.razorpayPaymentId &&
            recharge.razorpayPaymentId !== payment.id
        ) {
            throw new AppError(
                "Recharge is already associated with another payment",

                HttpStatusCode.CONFLICT,
            );
        }
    }
}