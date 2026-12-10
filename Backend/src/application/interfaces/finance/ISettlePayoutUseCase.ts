import { SettlePayoutInput } from "../../dtos/finance/PayoutTransactionInputDTO";

import { PayoutOperationResponseDTO } from "../../dtos/finance/PayoutOperationResponseDTO";

export interface ISettlePayoutUseCase {

    execute(
        adminId: string,
        payoutId: string,
        input: SettlePayoutInput,
    ): Promise<PayoutOperationResponseDTO>;
}