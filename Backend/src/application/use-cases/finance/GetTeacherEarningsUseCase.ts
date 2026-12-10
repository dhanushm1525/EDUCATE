import { ITeacherEarningRepository } from "../../../domain/repositories/earningRepositories/ITeacherEarningRepository";

import { IGetTeacherEarningsUseCase } from "../../interfaces/finance/IGetTeacherEarningsUseCase";

import {
    TeacherEarningsInput,
    TeacherEarningsResponseDTO,
} from "../../dtos/finance/TeacherEarningsResponseDTO";

import { FinanceResponseMapper } from "../../mappers/FinanceResponseMapper";

import { validateFinancePagination } from "../../utils/validateFinancePagination";

export class GetTeacherEarningsUseCase
    implements IGetTeacherEarningsUseCase {

    constructor(
        private readonly _teacherEarningRepository:
            ITeacherEarningRepository,
    ) { }

    async execute(
        teacherId: string,
        input: TeacherEarningsInput,
    ): Promise<TeacherEarningsResponseDTO> {

        const {
            page,
            limit,
            sourceType,
            status,
        } = input;

        validateFinancePagination(
            page,
            limit,
        );

        const { earnings, total } =
            await this._teacherEarningRepository
                .findAll({
                    teacherId,
                    sourceType,
                    status,
                    page,
                    limit,
                });

        return {
            earnings:
                FinanceResponseMapper.toEarningDTOList(
                    earnings,
                ),

            pagination:
                FinanceResponseMapper.toPagination(
                    page,
                    limit,
                    total,
                ),
        };
    }
}