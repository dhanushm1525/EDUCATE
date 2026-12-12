import {
    CheckoutRecoveryBatchInput,
    CheckoutRecoveryBatchResult,
    CheckoutRecoveryOperation,
    ILiveSessionCheckoutRecoveryBatchService,
} from "../interfaces/services/ILiveSessionCheckoutRecoveryBatchService";

import {
    ILiveSessionCheckoutRecoveryTransaction,
} from "../interfaces/services/ILiveSessionCheckoutRecoveryTransaction";

import {
    ILiveSessionCheckoutIntentRepository,
} from "../../domain/repositories/liveSessionRepositories/ILiveSessionCheckoutIntentRepository";

import {
    LiveSessionCheckoutIntent,
} from "../../domain/entities/LiveSessionCheckoutIntent";

export class LiveSessionCheckoutRecoveryBatchService
    implements ILiveSessionCheckoutRecoveryBatchService {

    constructor(
        private readonly _checkoutIntentRepository:
            ILiveSessionCheckoutIntentRepository,

        private readonly _recoveryTransaction:
            ILiveSessionCheckoutRecoveryTransaction,
    ) { }

    async processBatch(
        input: CheckoutRecoveryBatchInput,
    ): Promise<CheckoutRecoveryBatchResult> {

        this.validateInput(input);

        const now = new Date();

        const startedBefore = new Date(
            now.getTime() -
            input.staleGatewayRequestMs,
        );

        const result: CheckoutRecoveryBatchResult = {
            scanned: 0,
            expiredClaimsFailed: 0,
            markedForReconciliation: 0,
            skipped: 0,
            failed: 0,
            failures: [],
        };

        const [
            expiredClaims,
            staleGatewayRequests,
        ] = await Promise.all([

            this._checkoutIntentRepository
                .findExpiredClaims(
                    now,
                    input.limit,
                ),

            this._checkoutIntentRepository
                .findStaleGatewayRequests(
                    startedBefore,
                    input.limit,
                ),
        ]);

        for (const checkoutIntent of expiredClaims) {

            await this.processCandidate(
                checkoutIntent,
                "fail_expired_claim",
                result,
            );
        }

        for (const checkoutIntent of staleGatewayRequests) {

            await this.processCandidate(
                checkoutIntent,
                "mark_for_reconciliation",
                result,
            );
        }

        return result;
    }

    private async processCandidate(
        checkoutIntent: LiveSessionCheckoutIntent,
        operation: CheckoutRecoveryOperation,
        result: CheckoutRecoveryBatchResult,
    ): Promise<void> {

        result.scanned += 1;

        const checkoutIntentId =
            checkoutIntent.checkoutIntentId;

        try {

            if (!checkoutIntentId) {

                throw new Error(
                    "Checkout intent identifier is missing",
                );
            }

            if (operation === "fail_expired_claim") {

                const recoveryResult =
                    await this._recoveryTransaction
                        .failExpiredClaim({
                            checkoutIntentId,
                        });

                if (recoveryResult.changed) {

                    result.expiredClaimsFailed += 1;

                } else {

                    result.skipped += 1;
                }

                return;
            }

            const recoveryResult =
                await this._recoveryTransaction
                    .markForReconciliation({

                        checkoutIntentId,

                        reason:
                            "Stale gateway authorization requires reconciliation",
                    });

            if (recoveryResult.changed) {

                result.markedForReconciliation += 1;

            } else {

                result.skipped += 1;
            }

        } catch (error: unknown) {

            result.failed += 1;

            result.failures.push({

                checkoutIntentId:
                    checkoutIntentId ?? "unknown",

                operation,

                message:
                    error instanceof Error
                        ? error.message
                        : String(error),
            });
        }
    }

    private validateInput(
        input: CheckoutRecoveryBatchInput,
    ): void {

        if (
            !Number.isSafeInteger(input.limit) ||
            input.limit < 1 ||
            input.limit > 100
        ) {

            throw new Error(
                "Checkout recovery batch size must be between 1 and 100",
            );
        }

        if (
            !Number.isSafeInteger(
                input.staleGatewayRequestMs,
            ) ||
            input.staleGatewayRequestMs < 1000 ||
            input.staleGatewayRequestMs > 86_400_000
        ) {

            throw new Error(
                "Invalid stale gateway request threshold",
            );
        }
    }
}