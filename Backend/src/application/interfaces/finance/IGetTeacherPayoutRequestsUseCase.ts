import {
    PayoutRequestsInput,
    PayoutRequestsResponseDTO,
} from "../../dtos/finance/PayoutRequestsResponseDTO";

export interface IGetTeacherPayoutRequestsUseCase {

    execute(
        teacherId: string,
        input: PayoutRequestsInput,
    ): Promise<PayoutRequestsResponseDTO>;
}