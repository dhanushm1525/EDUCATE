import { ITeacherEarningRepository } from "../../../domain/repositories/earningRepositories/ITeacherEarningRepository";

import { IGetAdminFinanceSummaryUseCase } from "../../interfaces/finance/IGetAdminFinanceSummaryUseCase";

import { FinanceSummaryResponseDTO } from "../../dtos/finance/FinanceSummaryResponseDTO";

import { FinanceResponseMapper } from "../../mappers/FinanceResponseMapper";

export class GetAdminFinanceSummaryUseCase
    implements IGetAdminFinanceSummaryUseCase {

    constructor(
        private readonly _teacherEarningRepository:
            ITeacherEarningRepository,
    ) { }

    async execute(): Promise<FinanceSummaryResponseDTO> {

        const summary =
            await this._teacherEarningRepository
                .getSummary();

        return FinanceResponseMapper.toSummaryDTO(
            summary,
        );
    }
}