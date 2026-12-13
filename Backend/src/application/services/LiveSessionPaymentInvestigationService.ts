import {
    ILiveSessionPaymentInvestigationService,
    InvestigateLiveSessionPaymentInput,
    InvestigateLiveSessionPaymentResult,
    PaymentInvestigationOutcome,
} from "../interfaces/services/ILiveSessionPaymentInvestigationService";

import {
    IPaymentReconciliationGateway,
    RazorpayReconciliationOrder,
} from "../interfaces/services/IPaymentReconciliationGateway";

import {
    IPaymentRepository,
} from "../../domain/repositories/paymentRepositories/IPaymentRepository";

import {
    LiveSessionPayment,
    PaymentStatus,
} from "../../domain/entities/Payment";

import {
    LiveSessionCheckoutIntentPolicy,
} from "../../domain/policies/LiveSessionCheckoutIntentPolicy";

import {
    RevenueSourceType,
} from "../../shared/enums/RevenueSourceType";

import {
    LiveSessionPaymentInvestigationPolicy,
} from "../policies/LiveSessionPaymentInvestigationPolicy";

import { ILogger } from "../interfaces/services/ILogger";

export class LiveSessionPaymentInvestigationService
    implements ILiveSessionPaymentInvestigationService {

    constructor(
        private readonly _paymentRepository:
            IPaymentRepository,

        private readonly _paymentGateway:
            IPaymentReconciliationGateway,

        private readonly _logger: ILogger,
    ) {}

    // ============================================
    // INVESTIGATE LIVE SESSION PAYMENT
    // ============================================

    async investigate(
        input: InvestigateLiveSessionPaymentInput,
    ): Promise<InvestigateLiveSessionPaymentResult> {

        this.validateId(input.paymentId);

        const paymentId =
            input.paymentId.toLowerCase();

        // ========================================
        // RETRIEVE LOCAL PAYMENT
        // ========================================

        const payment =
            await this._paymentRepository.findById(
                paymentId,
            );

        if (!payment) {
            return {
                status: "skipped",

                paymentId,

                reason: "payment_not_found",
            };
        }

        // ========================================
        // VALIDATE PAYMENT SOURCE
        // ========================================

        if (
            payment.sourceType !==
            RevenueSourceType.LIVE_CLASS
        ) {
            return {
                status: "skipped",

                paymentId,

                reason: "unsupported_payment_source",
            };
        }

        this.validateLocalPayment(
            payment,
            paymentId,
        );

        // ========================================
        // FETCH INITIAL ORDER SNAPSHOT
        // ========================================

        const initialOrder =
            await this._paymentGateway.fetchOrder(
                payment.razorpayOrderId,
            );

        // ========================================
        // VALIDATE ORDER IDENTITY AND PRICING
        // ========================================

        if (
            initialOrder.id !==
                payment.razorpayOrderId ||

            initialOrder.amount !==
                payment.amount ||

            initialOrder.currency !==
                payment.currency ||

            initialOrder.receipt !==
                LiveSessionCheckoutIntentPolicy.generateReceipt(
                    payment.reservationAttemptId,
                )
        ) {
            return this.buildResult(
                paymentId,
                payment.razorpayOrderId,
                {
                    status: "manual_review_required",

                    reason: "order_details_mismatch",
                },
            );
        }

        // ========================================
        // FETCH ASSOCIATED PAYMENT ATTEMPTS
        // ========================================

        const attempts =
            await this._paymentGateway.fetchOrderPayments(
                payment.razorpayOrderId,
            );

        // ========================================
        // REFETCH ORDER TO DETECT STATE CHANGES
        // ========================================

        const latestOrder =
            await this._paymentGateway.fetchOrder(
                payment.razorpayOrderId,
            );

        if (
            !this.hasSameOrderSnapshot(
                initialOrder,
                latestOrder,
            )
        ) {
            return this.buildResult(
                paymentId,
                payment.razorpayOrderId,
                {
                    status: "manual_review_required",

                    reason:
                        "order_changed_during_investigation",
                },
            );
        }

        // ========================================
        // CLASSIFY OBSERVED FINANCIAL OUTCOME
        // ========================================

        const outcome =
            LiveSessionPaymentInvestigationPolicy.classify(
                payment,
                latestOrder,
                attempts,
            );

        // ========================================
        // RETURN INVESTIGATION RESULT
        // ========================================

        return this.buildResult(
            paymentId,
            payment.razorpayOrderId,
            outcome,
        );
    }

    // ============================================
    // VALIDATE LOCAL PAYMENT
    // ============================================

    private validateLocalPayment(
        payment: LiveSessionPayment,
        expectedPaymentId: string,
    ): void {

        if (
            payment.paymentId !==
                expectedPaymentId ||

            payment.sourceId !==
                payment.liveSessionId
        ) {
            throw new Error(
                "Invalid live session payment identity",
            );
        }

        this.validateId(payment.userId);

        this.validateId(payment.liveSessionId);

        this.validateId(payment.bookingId);

        LiveSessionCheckoutIntentPolicy
            .validateReservationAttemptId(
                payment.reservationAttemptId,
            );

        LiveSessionCheckoutIntentPolicy
            .validatePricing(
                payment.amount,
                payment.currency,
            );

        // ========================================
        // VALIDATE PRICING SNAPSHOT
        // ========================================

        if (
            payment.originalAmount !==
                payment.amount ||

            payment.discountAmount !== 0
        ) {
            throw new Error(
                "Invalid live session payment pricing snapshot",
            );
        }

        // ========================================
        // VALIDATE RAZORPAY REFERENCES
        // ========================================

        if (
            typeof payment.razorpayOrderId !== "string" ||

            !/^order_[a-zA-Z0-9]+$/.test(
                payment.razorpayOrderId,
            )
        ) {
            throw new Error(
                "Invalid stored Razorpay order identity",
            );
        }

        if (
            payment.razorpayPaymentId !== undefined &&

            (
                typeof payment.razorpayPaymentId !== "string" ||

                !/^pay_[a-zA-Z0-9]+$/.test(
                    payment.razorpayPaymentId,
                )
            )
        ) {
            throw new Error(
                "Invalid stored Razorpay payment identity",
            );
        }

        // ========================================
        // VALIDATE LOCAL PAYMENT STATUS
        // ========================================

        if (
            !Object.values(PaymentStatus).includes(
                payment.status,
            )
        ) {
            throw new Error(
                "Invalid local payment status",
            );
        }

        // ========================================
        // VALIDATE PAID TIMESTAMP
        // ========================================

        if (
            payment.paidAt !== undefined &&

            (
                !(payment.paidAt instanceof Date) ||

                !Number.isFinite(
                    payment.paidAt.getTime(),
                )
            )
        ) {
            throw new Error(
                "Invalid local payment timestamp",
            );
        }

        if (
            (
                payment.status === PaymentStatus.PAID ||

                payment.status === PaymentStatus.REFUNDED
            ) &&

            (
                !payment.razorpayPaymentId ||

                !payment.paidAt
            )
        ) {
            throw new Error(
                "Completed payment references are missing",
            );
        }

        if (
            payment.status !== PaymentStatus.PAID &&

            payment.status !== PaymentStatus.REFUNDED &&

            payment.paidAt !== undefined
        ) {
            throw new Error(
                "Inconsistent local payment lifecycle",
            );
        }
    }

    // ============================================
    // COMPARE EXTERNAL ORDER SNAPSHOTS
    // ============================================

    private hasSameOrderSnapshot(
        initial: RazorpayReconciliationOrder,
        latest: RazorpayReconciliationOrder,
    ): boolean {

        return (
            initial.id === latest.id &&

            initial.amount === latest.amount &&

            initial.currency === latest.currency &&

            initial.receipt === latest.receipt &&

            initial.status === latest.status &&

            initial.amountPaid === latest.amountPaid &&

            initial.amountDue === latest.amountDue
        );
    }

    // ============================================
    // BUILD INVESTIGATION RESULT
    // ============================================

    private buildResult(
        paymentId: string,
        razorpayOrderId: string,
        outcome: PaymentInvestigationOutcome,
    ): InvestigateLiveSessionPaymentResult {

        const investigatedAt =
            new Date();

        const context = {
            paymentId,

            razorpayOrderId,

            outcome,

            investigatedAt:
                investigatedAt.toISOString(),
        };

        if (
            outcome.status ===
            "manual_review_required"
        ) {
            this._logger.warn(
                "Live session payment requires further investigation",
                context,
            );
        } else {
            this._logger.info(
                "Live session payment investigation completed",
                context,
            );
        }

        return {
            status: "investigated",

            paymentId,

            razorpayOrderId,

            investigatedAt,

            outcome,
        };
    }

    // ============================================
    // VALIDATE INTERNAL IDENTIFIER
    // ============================================

    private validateId(
        id: string,
    ): void {

        if (
            typeof id !== "string" ||

            !/^[a-fA-F0-9]{24}$/.test(id)
        ) {
            throw new Error(
                "Invalid payment investigation identity",
            );
        }
    }
}