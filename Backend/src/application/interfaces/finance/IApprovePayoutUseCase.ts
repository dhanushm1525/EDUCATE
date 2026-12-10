import { PayoutOperationResponseDTO } from "../../dtos/finance/PayoutOperationResponseDTO";

export interface IApprovePayoutUseCase {

    execute(
        adminId: string,
        payoutId: string,
    ): Promise<PayoutOperationResponseDTO>;
}