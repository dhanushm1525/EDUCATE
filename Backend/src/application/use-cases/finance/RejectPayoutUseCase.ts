import { IRejectPayoutUseCase } from "../../interfaces/finance/IRejectPayoutUseCase";

import { IRejectPayoutTransaction } from "../../interfaces/services/IRejectPayoutTransaction";

import { RejectPayoutInput } from "../../dtos/finance/PayoutTransactionInputDTO";

import { PayoutOperationResponseDTO } from "../../dtos/finance/PayoutOperationResponseDTO";

import { FinanceResponseMapper } from "../../mappers/FinanceResponseMapper";

import { PayoutPolicy } from "../../../domain/policies/PayoutPolicy";

export class RejectPayoutUseCase
    implements IRejectPayoutUseCase {

    constructor(
        private readonly _rejectPayoutTransaction:
            IRejectPayoutTransaction,
    ) { }

    async execute(
        adminId: string,
        payoutId: string,
        input: RejectPayoutInput,
    ): Promise<PayoutOperationResponseDTO> {

        // ============================================
        // VALIDATE REJECTION REASON
        // ============================================

        const rejectionReason =
            PayoutPolicy.validateRejectionReason(
                input.rejectionReason,
            );

        // ============================================
        // REJECT PAYOUT AND RELEASE FUNDS
        // ============================================

        const result =
            await this._rejectPayoutTransaction.execute({
                adminId,

                payoutId,

                rejectionReason,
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