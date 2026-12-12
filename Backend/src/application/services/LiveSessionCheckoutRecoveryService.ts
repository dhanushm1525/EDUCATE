import {
    ILiveSessionCheckoutRecoveryService,
    RecoverLiveSessionCheckoutInput,
} from "../interfaces/services/ILiveSessionCheckoutRecoveryService";
import { ILiveSessionCheckoutRecoveryTransaction } from "../interfaces/services/ILiveSessionCheckoutRecoveryTransaction";
import { ILogger } from "../interfaces/services/ILogger";

export class LiveSessionCheckoutRecoveryService
    implements ILiveSessionCheckoutRecoveryService {
    constructor(
        private readonly _recoveryTransaction: ILiveSessionCheckoutRecoveryTransaction,
        private readonly _logger: ILogger,
    ) {}

    async recover(input: RecoverLiveSessionCheckoutInput): Promise<void> {
        const { checkoutIntentId, reason, razorpayOrder } = input;

        const context = {
            checkoutIntentId,
            reason,
            razorpayOrderId: razorpayOrder?.id,
        };

        // ============================================
        // ATTEMPT RECOVERY WITH KNOWN GATEWAY ORDER
        // ============================================
        try {
            const result = await this._recoveryTransaction.markForReconciliation({
                checkoutIntentId,
                reason,
                razorpayOrder,
            });

            this._logger.warn("Live session checkout recovery processed", {
                ...context,
                changed: result.changed,
            });

            return;
        } catch (error: unknown) {
            this._logger.error("Live session checkout recovery failed", {
                ...context,
                error:
                    error instanceof Error
                        ? error.message
                        : "Unknown recovery error",
            });
        }

        // ============================================
        // NO KNOWN ORDER AVAILABLE FOR FALLBACK
        // ============================================
        if (!razorpayOrder) {
            return;
        }

        // ============================================
        // FALLBACK WITHOUT UNVERIFIED ORDER DETAILS
        // ============================================
        try {
            const result = await this._recoveryTransaction.markForReconciliation({
                checkoutIntentId,
                reason,
            });

            this._logger.warn("Live session checkout fallback recovery processed", {
                ...context,
                changed: result.changed,
            });
        } catch (error: unknown) {
            this._logger.error("Live session checkout fallback recovery failed", {
                ...context,
                error:
                    error instanceof Error
                        ? error.message
                        : "Unknown fallback recovery error",
            });
        }
    }
}