import { ReservePayoutTransactionInput } from "../../dtos/finance/PayoutTransactionInputDTO";

import { PayoutTransactionResult } from "../../dtos/finance/PayoutTransactionResultDTO";

export interface IReservePayoutTransaction {

    execute(
        input: ReservePayoutTransactionInput,
    ): Promise<PayoutTransactionResult>;
}