import { ITeacherEarningRepository } from "../../../domain/repositories/earningRepositories/ITeacherEarningRepository";

import { IGetTeacherFinanceSummaryUseCase } from "../../interfaces/finance/IGetTeacherFinanceSummaryUseCase";

import { FinanceSummaryResponseDTO } from "../../dtos/finance/FinanceSummaryResponseDTO";

import { FinanceResponseMapper } from "../../mappers/FinanceResponseMapper";

export class GetTeacherFinanceSummaryUseCase
    implements IGetTeacherFinanceSummaryUseCase {

    constructor(
        private readonly _teacherEarningRepository:
            ITeacherEarningRepository,
    ) { }

    async execute(
        teacherId: string,
    ): Promise<FinanceSummaryResponseDTO> {

        const summary =
            await this._teacherEarningRepository
                .getSummary(teacherId);

        return FinanceResponseMapper.toSummaryDTO(
            summary,
        );
    }
}