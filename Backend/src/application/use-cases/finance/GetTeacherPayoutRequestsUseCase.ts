import { IPayoutRequestRepository } from "../../../domain/repositories/earningRepositories/IPayoutRequestRepository";

import { IGetTeacherPayoutRequestsUseCase } from "../../interfaces/finance/IGetTeacherPayoutRequestsUseCase";

import {
    PayoutRequestsInput,
    PayoutRequestsResponseDTO,
} from "../../dtos/finance/PayoutRequestsResponseDTO";

import { FinanceResponseMapper } from "../../mappers/FinanceResponseMapper";

import { validateFinancePagination } from "../../utils/validateFinancePagination";

export class GetTeacherPayoutRequestsUseCase
    implements IGetTeacherPayoutRequestsUseCase {

    constructor(
        private readonly _payoutRequestRepository:
            IPayoutRequestRepository,
    ) { }

    async execute(
        teacherId: string,
        input: PayoutRequestsInput,
    ): Promise<PayoutRequestsResponseDTO> {

        const {
            page,
            limit,
            status,
        } = input;

        validateFinancePagination(
            page,
            limit,
        );

        const { payouts, total } =
            await this._payoutRequestRepository
                .findAll({
                    teacherId,
                    status,
                    page,
                    limit,
                });

        return {
            payouts:
                FinanceResponseMapper.toPayoutDTOList(
                    payouts,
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