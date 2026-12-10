import { ISettlePayoutUseCase } from "../../interfaces/finance/ISettlePayoutUseCase";

import { ISettlePayoutTransaction } from "../../interfaces/services/ISettlePayoutTransaction";

import { SettlePayoutInput } from "../../dtos/finance/PayoutTransactionInputDTO";

import { PayoutOperationResponseDTO } from "../../dtos/finance/PayoutOperationResponseDTO";

import { FinanceResponseMapper } from "../../mappers/FinanceResponseMapper";

import { PayoutPolicy } from "../../../domain/policies/PayoutPolicy";

export class SettlePayoutUseCase
    implements ISettlePayoutUseCase {

    constructor(
        private readonly _settlePayoutTransaction:
            ISettlePayoutTransaction,
    ) { }

    async execute(
        adminId: string,
        payoutId: string,
        input: SettlePayoutInput,
    ): Promise<PayoutOperationResponseDTO> {

        // ============================================
        // VALIDATE SETTLEMENT REFERENCE
        // ============================================

        const settlementReference =
            PayoutPolicy.validateSettlementReference(
                input.settlementReference,
            );

        // ============================================
        // SETTLE APPROVED PAYOUT
        // ============================================

        const result =
            await this._settlePayoutTransaction.execute({
                adminId,

                payoutId,

                settlementReference,
            });

        // ============================================
        // MAP RESPONSE
        // ============================================

        return {
            payout:
                FinanceResponseMapper.toPayoutDTO(
                    result.payout,
                ),

            wallet:
                FinanceResponseMapper.toWalletDTO(
                    result.wallet,
                ),

            alreadyCompleted:
                result.alreadyCompleted,
        };
    }
}