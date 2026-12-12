export type CheckoutRecoveryOperation =
    | "fail_expired_claim"
    | "mark_for_reconciliation";

export interface CheckoutRecoveryFailure {

    checkoutIntentId: string;

    operation: CheckoutRecoveryOperation;

    message: string;
}

export interface CheckoutRecoveryBatchInput {

    limit: number;

    staleGatewayRequestMs: number;
}

export interface CheckoutRecoveryBatchResult {

    scanned: number;

    expiredClaimsFailed: number;

    markedForReconciliation: number;

    skipped: number;

    failed: number;

    failures: CheckoutRecoveryFailure[];
}

export interface ILiveSessionCheckoutRecoveryBatchService {

    processBatch(
        input: CheckoutRecoveryBatchInput,
    ): Promise<CheckoutRecoveryBatchResult>;
}