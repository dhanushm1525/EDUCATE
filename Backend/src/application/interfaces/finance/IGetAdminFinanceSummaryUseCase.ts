import { FinanceSummaryResponseDTO } from "../../dtos/finance/FinanceSummaryResponseDTO";

export interface IGetAdminFinanceSummaryUseCase {

    execute(): Promise<FinanceSummaryResponseDTO>;
}