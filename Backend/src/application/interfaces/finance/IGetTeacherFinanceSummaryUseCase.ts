import { FinanceSummaryResponseDTO } from "../../dtos/finance/FinanceSummaryResponseDTO";

export interface IGetTeacherFinanceSummaryUseCase {

    execute(
        teacherId: string,
    ): Promise<FinanceSummaryResponseDTO>;
}