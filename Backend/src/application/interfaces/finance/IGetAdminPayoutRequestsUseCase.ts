import {
    AdminPayoutRequestsInput,
    PayoutRequestsResponseDTO,
} from "../../dtos/finance/PayoutRequestsResponseDTO";

export interface IGetAdminPayoutRequestsUseCase {

    execute(
        input: AdminPayoutRequestsInput,
    ): Promise<PayoutRequestsResponseDTO>;
}