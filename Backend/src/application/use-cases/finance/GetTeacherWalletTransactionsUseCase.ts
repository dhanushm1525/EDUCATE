import { IWalletTransactionRepository } from "../../../domain/repositories/earningRepositories/IWalletTransactionRepository";

import { IGetTeacherWalletTransactionsUseCase } from "../../interfaces/finance/IGetTeacherWalletTransactionsUseCase";

import {
    WalletTransactionsInput,
    WalletTransactionsResponseDTO,
} from "../../dtos/finance/WalletTransactionsResponseDTO";

import { FinanceResponseMapper } from "../../mappers/FinanceResponseMapper";

import { validateFinancePagination } from "../../utils/validateFinancePagination";

export class GetTeacherWalletTransactionsUseCase
    implements IGetTeacherWalletTransactionsUseCase {

    constructor(
        private readonly _walletTransactionRepository:
            IWalletTransactionRepository,
    ) { }

    async execute(
        teacherId: string,
        input: WalletTransactionsInput,
    ): Promise<WalletTransactionsResponseDTO> {

        const {
            page,
            limit,
            type,
        } = input;

        validateFinancePagination(
            page,
            limit,
        );

        const { transactions, total } =
            await this._walletTransactionRepository
                .findAll({
                    userId: teacherId,
                    type,
                    page,
                    limit,
                });

        return {
            transactions:
                FinanceResponseMapper
                    .toWalletTransactionDTOList(
                        transactions,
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