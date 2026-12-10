import { RejectPayoutTransactionInput } from "../../dtos/finance/PayoutTransactionInputDTO";

import { PayoutTransactionResult } from "../../dtos/finance/PayoutTransactionResultDTO";

export interface IRejectPayoutTransaction {

    execute(
        input: RejectPayoutTransactionInput,
    ): Promise<PayoutTransactionResult>;
}