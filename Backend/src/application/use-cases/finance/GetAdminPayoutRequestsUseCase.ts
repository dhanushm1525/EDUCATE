import { IPayoutRequestRepository } from "../../../domain/repositories/earningRepositories/IPayoutRequestRepository";

import { IGetAdminPayoutRequestsUseCase } from "../../interfaces/finance/IGetAdminPayoutRequestsUseCase";

import {
    AdminPayoutRequestsInput,
    PayoutRequestsResponseDTO,
} from "../../dtos/finance/PayoutRequestsResponseDTO";

import { FinanceResponseMapper } from "../../mappers/FinanceResponseMapper";

import { validateFinancePagination } from "../../utils/validateFinancePagination";

export class GetAdminPayoutRequestsUseCase
    implements IGetAdminPayoutRequestsUseCase {

    constructor(
        private readonly _payoutRequestRepository:
            IPayoutRequestRepository,
    ) { }

    async execute(
        input: AdminPayoutRequestsInput,
    ): Promise<PayoutRequestsResponseDTO> {

        const {
            teacherId,
            status,
            page,
            limit,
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