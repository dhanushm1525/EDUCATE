import { ApprovePayoutTransactionInput } from "../../dtos/finance/PayoutTransactionInputDTO";

import { PayoutTransactionResult } from "../../dtos/finance/PayoutTransactionResultDTO";

export interface IApprovePayoutTransaction {

    execute(
        input: ApprovePayoutTransactionInput,
    ): Promise<PayoutTransactionResult>;
}