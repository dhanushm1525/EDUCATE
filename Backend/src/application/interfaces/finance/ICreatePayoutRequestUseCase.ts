import { CreatePayoutRequestInput } from "../../dtos/finance/PayoutTransactionInputDTO";

import { PayoutOperationResponseDTO } from "../../dtos/finance/PayoutOperationResponseDTO";

export interface ICreatePayoutRequestUseCase {

    execute(
        teacherId: string,
        input: CreatePayoutRequestInput,
    ): Promise<PayoutOperationResponseDTO>;
}