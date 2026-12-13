export interface InvestigateLiveSessionPaymentInput {
    paymentId: string;
}

export type PaymentInvestigationManualReason =
    | "order_details_mismatch"
    | "invalid_order_state"
    | "payment_details_mismatch"
    | "invalid_payment_state"
    | "duplicate_payment_attempt"
    | "multiple_financial_attempts"
    | "conflicting_pending_attempts"
    | "order_payment_state_mismatch"
    | "local_payment_state_mismatch"
    | "order_changed_during_investigation";

export type PaymentInvestigationOutcome =
    | {
        status: "no_payment_observed";
        failedAttempts: number;
    }
    | {
        status: "pending";
        createdAttempts: number;
        authorizedAttempts: number;
        failedAttempts: number;
    }
    | {
        status: "captured";
        razorpayPaymentId: string;
        amount: number;
        currency: "INR";
    }
    | {
        status: "partially_refunded";
        razorpayPaymentId: string;
        amount: number;
        amountRefunded: number;
        remainingAmount: number;
        currency: "INR";
    }
    | {
        status: "fully_refunded";
        razorpayPaymentId: string;
        amount: number;
        amountRefunded: number;
        currency: "INR";
    }
    | {
        status: "manual_review_required";
        reason: PaymentInvestigationManualReason;
    };

export type InvestigateLiveSessionPaymentResult =
    | {
        status: "skipped";
        paymentId: string;
        reason:
            | "payment_not_found"
            | "unsupported_payment_source";
    }
    | {
        status: "investigated";
        paymentId: string;
        razorpayOrderId: string;
        investigatedAt: Date;
        outcome: PaymentInvestigationOutcome;
    };

export interface ILiveSessionPaymentInvestigationService {
    investigate(
        input: InvestigateLiveSessionPaymentInput,
    ): Promise<InvestigateLiveSessionPaymentResult>;
}