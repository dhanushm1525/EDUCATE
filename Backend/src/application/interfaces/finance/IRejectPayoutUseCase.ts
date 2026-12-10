import { RejectPayoutInput } from "../../dtos/finance/PayoutTransactionInputDTO";

import { PayoutOperationResponseDTO } from "../../dtos/finance/PayoutOperationResponseDTO";

export interface IRejectPayoutUseCase {

    execute(
        adminId: string,
        payoutId: string,
        input: RejectPayoutInput,
    ): Promise<PayoutOperationResponseDTO>;
}