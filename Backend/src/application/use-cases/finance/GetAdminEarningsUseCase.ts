import { ITeacherEarningRepository } from "../../../domain/repositories/earningRepositories/ITeacherEarningRepository";

import { IGetAdminEarningsUseCase } from "../../interfaces/finance/IGetAdminEarningsUseCase";

import {
    AdminEarningsInput,
    TeacherEarningsResponseDTO,
} from "../../dtos/finance/TeacherEarningsResponseDTO";

import { FinanceResponseMapper } from "../../mappers/FinanceResponseMapper";

import { validateFinancePagination } from "../../utils/validateFinancePagination";

export class GetAdminEarningsUseCase
    implements IGetAdminEarningsUseCase {

    constructor(
        private readonly _teacherEarningRepository:
            ITeacherEarningRepository,
    ) { }

    async execute(
        input: AdminEarningsInput,
    ): Promise<TeacherEarningsResponseDTO> {

        const {
            teacherId,
            sourceType,
            status,
            page,
            limit,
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