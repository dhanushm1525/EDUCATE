export interface ReconcileLiveSessionCheckoutInput {
    checkoutIntentId: string;
}

export type CheckoutReconciliationUnresolvedReason =
    | "order_not_found"
    | "multiple_orders_found"
    | "order_search_incomplete"
    | "order_details_mismatch";

export type CheckoutReconciliationSkippedReason =
    | "checkout_not_found"
    | "checkout_not_eligible";

export type ReconcileLiveSessionCheckoutResult =
    | {
        status: "recovered";
        checkoutIntentId: string;
        paymentId: string;
        razorpayOrderId: string;
        alreadyPersisted: boolean;
    }
    | {
        status: "unresolved";
        checkoutIntentId: string;
        reason: CheckoutReconciliationUnresolvedReason;
    }
    | {
        status: "skipped";
        checkoutIntentId: string;
        reason: CheckoutReconciliationSkippedReason;
    };

export interface ILiveSessionCheckoutReconciliationService {
    reconcile(
        input: ReconcileLiveSessionCheckoutInput,
    ): Promise<ReconcileLiveSessionCheckoutResult>;
}