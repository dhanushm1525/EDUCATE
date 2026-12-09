import {
    IPaymentRecoveryService,
    RecoverPaymentOrderInput,
} from "../interfaces/services/IPaymentRecoveryService";

import { ICouponReleaseTransaction } from "../interfaces/services/ICouponReleaseTransaction";

import { ILogger } from "../interfaces/services/ILogger";

import { PaymentOrderFailureStage } from "../../shared/enums/PaymentOrderFailureStage";

export class PaymentRecoveryService
    implements IPaymentRecoveryService {
    constructor(
        private readonly _couponReleaseTransaction:
            ICouponReleaseTransaction,

        private readonly _logger: ILogger,
    ) { }

    async recover(
        input: RecoverPaymentOrderInput,
    ): Promise<void> {

        const {
            userId,
            courseId,
            redemptionId,
            receipt,
            razorpayOrderId,
            stage,
        } = input;

        const context = {
            userId,
            courseId,
            redemptionId,
            receipt,
            razorpayOrderId,
            stage,
        };

        // ============================================
        // FAILURE BEFORE CONTACTING PAYMENT GATEWAY
        // ============================================

        if (
            stage === PaymentOrderFailureStage.PRE_GATEWAY
        ) {

            if (!redemptionId) {
                return;
            }

            try {

                const result =
                    await this._couponReleaseTransaction.execute({
                        redemptionId,
                    });

                this._logger.info(
                    "Coupon reservation released after checkout failure",
                    {
                        ...context,
                        alreadyReleased:
                            result.alreadyReleased,
                    },
                );

            } catch (error) {

                this._logger.error(
                    "Failed to release coupon reservation",
                    {
                        ...context,

                        error:
                            error instanceof Error
                                ? error.message
                                : "Unknown error",
                    },
                );
            }

            return;
        }

        // ============================================
        // GATEWAY OR PAYMENT PERSISTENCE FAILURE
        // ============================================

        // An external payment order may already exist.
        // Retain the reservation for reconciliation.

        this._logger.warn(
            "Payment order requires reconciliation",
            context,
        );
    }
}