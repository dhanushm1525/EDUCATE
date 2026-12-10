import { SettlePayoutTransactionInput } from "../../dtos/finance/PayoutTransactionInputDTO";

import { PayoutTransactionResult } from "../../dtos/finance/PayoutTransactionResultDTO";

export interface ISettlePayoutTransaction {

    execute(
        input: SettlePayoutTransactionInput,
    ): Promise<PayoutTransactionResult>;
}