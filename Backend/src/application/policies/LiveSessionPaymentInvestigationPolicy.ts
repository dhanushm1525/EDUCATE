import {
    LiveSessionPayment,
    PaymentStatus,
} from "../../domain/entities/Payment";

import {
    LiveSessionCheckoutIntentPolicy,
} from "../../domain/policies/LiveSessionCheckoutIntentPolicy";

import {
    RazorpayReconciliationOrder,
    RazorpayReconciliationPayment,
} from "../interfaces/services/IPaymentReconciliationGateway";

import {
    PaymentInvestigationOutcome,
    PaymentInvestigationManualReason,
} from "../interfaces/services/ILiveSessionPaymentInvestigationService";

export class LiveSessionPaymentInvestigationPolicy {

    // ============================================
    // CLASSIFY PAYMENT OUTCOME
    // ============================================

    static classify(
        payment: LiveSessionPayment,
        order: RazorpayReconciliationOrder,
        attempts: RazorpayReconciliationPayment[],
    ): PaymentInvestigationOutcome {

        // ========================================
        // VALIDATE ORDER CORRESPONDENCE
        // ========================================

        const expectedReceipt =
            LiveSessionCheckoutIntentPolicy.generateReceipt(
                payment.reservationAttemptId,
            );

        if (
            order.id !== payment.razorpayOrderId ||

            order.amount !== payment.amount ||

            order.currency !== payment.currency ||

            order.receipt !== expectedReceipt
        ) {
            return this.manual(
                "order_details_mismatch",
            );
        }

        if (!this.isValidOrderState(order)) {
            return this.manual(
                "invalid_order_state",
            );
        }

        // ========================================
        // CLASSIFY INDIVIDUAL PAYMENT ATTEMPTS
        // ========================================

        const seenPaymentIds = new Set<string>();

        const financialAttempts:
            RazorpayReconciliationPayment[] = [];

        let createdAttempts = 0;

        let authorizedAttempts = 0;

        let failedAttempts = 0;

        for (const attempt of attempts) {

            // ====================================
            // VALIDATE PAYMENT CORRESPONDENCE
            // ====================================

            if (
                typeof attempt.id !== "string" ||

                !/^pay_[a-zA-Z0-9]+$/.test(
                    attempt.id,
                ) ||

                attempt.order_id !== order.id ||

                attempt.amount !== payment.amount ||

                attempt.currency !== payment.currency
            ) {
                return this.manual(
                    "payment_details_mismatch",
                );
            }

            // ====================================
            // PREVENT DUPLICATE ATTEMPT COUNTING
            // ====================================

            if (seenPaymentIds.has(attempt.id)) {
                return this.manual(
                    "duplicate_payment_attempt",
                );
            }

            seenPaymentIds.add(attempt.id);

            // ====================================
            // VALIDATE PAYMENT STATE
            // ====================================

            if (!this.isValidPaymentState(attempt)) {
                return this.manual(
                    "invalid_payment_state",
                );
            }

            // ====================================
            // COUNT PAYMENT OUTCOMES
            // ====================================

            switch (attempt.status) {

                case "created":

                    createdAttempts++;

                    break;

                case "authorized":

                    authorizedAttempts++;

                    break;

                case "failed":

                    failedAttempts++;

                    break;

                case "captured":
                case "refunded":
                    financialAttempts.push(attempt);
                    break;

                default:

                    return this.manual(
                        "invalid_payment_state",
                    );
            }
        }

        // ========================================
        // DETECT MULTIPLE FINANCIAL ATTEMPTS
        // ========================================

        if (financialAttempts.length > 1) {
            return this.manual(
                "multiple_financial_attempts",
            );
        }

        // ========================================
        // VALIDATE LOCAL PAYMENT REFERENCE
        // ========================================

        if (
            payment.razorpayPaymentId !== undefined &&

            !seenPaymentIds.has(
                payment.razorpayPaymentId,
            )
        ) {
            return this.manual(
                "local_payment_state_mismatch",
            );
        }

        // ========================================
        // NO CAPTURED OR REFUNDED PAYMENT
        // ========================================

        if (financialAttempts.length === 0) {

            if (
                order.status === "paid" ||

                order.amountPaid !== 0 ||

                order.amountDue !== order.amount ||

                (
                    order.status === "created" &&
                    attempts.length > 0
                ) ||

                (
                    order.status === "attempted" &&
                    attempts.length === 0
                )
            ) {
                return this.manual(
                    "order_payment_state_mismatch",
                );
            }

            if (
                payment.status === PaymentStatus.PAID ||

                payment.status === PaymentStatus.REFUNDED ||

                payment.paidAt !== undefined
            ) {
                return this.manual(
                    "local_payment_state_mismatch",
                );
            }

            if (
                createdAttempts > 0 ||

                authorizedAttempts > 0
            ) {
                return {
                    status: "pending",

                    createdAttempts,

                    authorizedAttempts,

                    failedAttempts,
                };
            }

            return {
                status: "no_payment_observed",

                failedAttempts,
            };
        }

        // ========================================
        // ONE FINANCIAL PAYMENT FOUND
        // ========================================

        const financialAttempt =
            financialAttempts[0];

        // ========================================
        // DETECT CONFLICTING ACTIVE ATTEMPTS
        // ========================================

        if (
            createdAttempts > 0 ||

            authorizedAttempts > 0
        ) {
            return this.manual(
                "conflicting_pending_attempts",
            );
        }

        // ========================================
        // CROSS-CHECK ORDER PAYMENT STATE
        // ========================================

        if (
            order.status !== "paid" ||

            order.amountPaid !== order.amount ||

            order.amountDue !== 0
        ) {
            return this.manual(
                "order_payment_state_mismatch",
            );
        }

        // ========================================
        // VALIDATE EXISTING LOCAL PAYMENT ID
        // ========================================

        if (
            payment.razorpayPaymentId !== undefined &&

            payment.razorpayPaymentId !==
            financialAttempt.id
        ) {
            return this.manual(
                "local_payment_state_mismatch",
            );
        }

        const amountRefunded =
            financialAttempt.amountRefunded;

        if (amountRefunded === null) {
            return this.manual(
                "invalid_payment_state",
            );
        }

        // ========================================
        // PROTECT LOCAL TERMINAL STATES
        // ========================================

        if (
            payment.status === PaymentStatus.FAILED ||

            (
                payment.status === PaymentStatus.REFUNDED &&

                amountRefunded !== financialAttempt.amount
            )
        ) {
            return this.manual(
                "local_payment_state_mismatch",
            );
        }

        // ========================================
        // FULL REFUND
        // ========================================

        if (
            amountRefunded ===
            financialAttempt.amount
        ) {
            return {
                status: "fully_refunded",

                razorpayPaymentId:
                    financialAttempt.id,

                amount:
                    financialAttempt.amount,

                amountRefunded,

                currency: "INR",
            };
        }

        // ========================================
        // PARTIAL REFUND
        // ========================================

        if (amountRefunded > 0) {
            return {
                status: "partially_refunded",

                razorpayPaymentId:
                    financialAttempt.id,

                amount:
                    financialAttempt.amount,

                amountRefunded,

                remainingAmount:
                    financialAttempt.amount -
                    amountRefunded,

                currency: "INR",
            };
        }

        // ========================================
        // CAPTURED WITHOUT REFUND
        // ========================================

        return {
            status: "captured",

            razorpayPaymentId:
                financialAttempt.id,

            amount:
                financialAttempt.amount,

            currency: "INR",
        };
    }

    // ============================================
    // VALIDATE EXTERNAL ORDER STATE
    // ============================================

    private static isValidOrderState(
        order: RazorpayReconciliationOrder,
    ): boolean {

        if (
            !Number.isSafeInteger(order.amount) ||

            !Number.isSafeInteger(order.amountPaid) ||

            !Number.isSafeInteger(order.amountDue) ||

            order.amount <= 0 ||

            order.amountPaid < 0 ||

            order.amountDue < 0 ||

            order.amountPaid > order.amount ||

            order.amountDue > order.amount ||

            order.amountPaid + order.amountDue !==
            order.amount
        ) {
            return false;
        }

        switch (order.status) {

            case "created":
            case "attempted":
                return (
                    order.amountPaid === 0 &&
                    order.amountDue === order.amount
                );

            case "paid":

                return (
                    order.amountPaid === order.amount &&

                    order.amountDue === 0
                );

            default:

                return false;
        }
    }

    // ============================================
    // VALIDATE INDIVIDUAL PAYMENT STATE
    // ============================================

    private static isValidPaymentState(
        payment: RazorpayReconciliationPayment,
    ): boolean {

        if (
            !Number.isSafeInteger(payment.amount) ||

            payment.amount <= 0 ||

            typeof payment.captured !== "boolean"
        ) {
            return false;
        }

        const refunded =
            payment.amountRefunded;

        if (
            refunded !== null &&

            (
                !Number.isSafeInteger(refunded) ||

                refunded < 0 ||

                refunded > payment.amount
            )
        ) {
            return false;
        }

        switch (payment.status) {

            // ====================================
            // NON-CAPTURED PAYMENT ATTEMPTS
            // ====================================
            case "created":
            case "authorized":
            case "failed":
                return (
                    payment.captured === false &&
                    (
                        refunded === null ||
                        refunded === 0
                    ) &&
                    payment.refundStatus === null
                );

            // ====================================
            // CAPTURED PAYMENT
            // ====================================

            case "captured":

                if (
                    payment.captured !== true ||

                    refunded === null
                ) {
                    return false;
                }

                if (refunded === 0) {
                    return payment.refundStatus === null;
                }

                if (refunded < payment.amount) {
                    return payment.refundStatus === "partial";
                }

                return false;

            // ====================================
            // FULLY REFUNDED PAYMENT
            // ====================================

            case "refunded":

                return (
                    payment.captured === true &&

                    refunded === payment.amount &&

                    payment.refundStatus === "full"
                );

            default:

                return false;
        }
    }

    // ============================================
    // BUILD MANUAL REVIEW OUTCOME
    // ============================================

    private static manual(
        reason: PaymentInvestigationManualReason,
    ): PaymentInvestigationOutcome {

        return {
            status: "manual_review_required",

            reason,
        };
    }
}