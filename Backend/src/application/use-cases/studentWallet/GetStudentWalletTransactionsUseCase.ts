import {
    IGetStudentWalletTransactionsUseCase,
    GetStudentWalletTransactionsInput,
} from "../../interfaces/studentWallet/IGetStudentWalletTransactionsUseCase";

import { IStudentWalletTransactionRepository } from "../../../domain/repositories/studentWalletRepositories/IStudentWalletTransactionRepository";

import { StudentWalletTransactionHistoryResponseDTO } from "../../dtos/studentWallet/StudentWalletResponseDTO";

import { StudentWalletResponseMapper } from "../../mappers/StudentWalletResponseMapper";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetStudentWalletTransactionsUseCase
    implements IGetStudentWalletTransactionsUseCase {
    constructor(
        private readonly _studentWalletTransactionRepository:
            IStudentWalletTransactionRepository,
    ) { }

    // ============================================
    // EXECUTE GET WALLET TRANSACTIONS
    // ============================================

    async execute(
        input: GetStudentWalletTransactionsInput,
    ): Promise<StudentWalletTransactionHistoryResponseDTO> {
        // ============================================
        // VALIDATE USER ID
        // ============================================

        const objectIdPattern =
            /^[a-f\d]{24}$/i;

        if (!objectIdPattern.test(input.userId)) {
            throw new AppError(
                "Invalid user ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        // ============================================
        // RETRIEVE TRANSACTION HISTORY
        // ============================================

        const result =
            await this._studentWalletTransactionRepository.findByUserId(
                {
                    userId: input.userId,

                    type: input.type,

                    fromDate: input.fromDate,

                    toDate: input.toDate,

                    page: input.page,

                    limit: input.limit,
                },
            );

        // ============================================
        // MAP TRANSACTION HISTORY RESPONSE
        // ============================================

        return StudentWalletResponseMapper.toTransactionHistoryDTO(
            result,
        );
    }
}