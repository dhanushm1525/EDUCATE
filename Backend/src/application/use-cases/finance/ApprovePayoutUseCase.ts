import { IApprovePayoutUseCase } from "../../interfaces/finance/IApprovePayoutUseCase";

import { IApprovePayoutTransaction } from "../../interfaces/services/IApprovePayoutTransaction";

import { PayoutOperationResponseDTO } from "../../dtos/finance/PayoutOperationResponseDTO";

import { FinanceResponseMapper } from "../../mappers/FinanceResponseMapper";

export class ApprovePayoutUseCase
    implements IApprovePayoutUseCase {

    constructor(
        private readonly _approvePayoutTransaction:
            IApprovePayoutTransaction,
    ) { }

    async execute(
        adminId: string,
        payoutId: string,
    ): Promise<PayoutOperationResponseDTO> {

        // ============================================
        // APPROVE PAYOUT
        // ============================================

        const result =
            await this._approvePayoutTransaction.execute({
                adminId,
                payoutId,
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