import { StudentWalletTransactionType } from "../../../shared/enums/StudentWalletTransactionType";

import { StudentWalletTransactionHistoryResponseDTO } from "../../dtos/studentWallet/StudentWalletResponseDTO";

// ============================================
// TRANSACTION HISTORY INPUT
// ============================================

export interface GetStudentWalletTransactionsInput {
    userId: string;

    type?: StudentWalletTransactionType;

    fromDate?: Date;

    toDate?: Date;

    page: number;

    limit: number;
}

// ============================================
// USE CASE INTERFACE
// ============================================

export interface IGetStudentWalletTransactionsUseCase {
    execute(
        input: GetStudentWalletTransactionsInput,
    ): Promise<StudentWalletTransactionHistoryResponseDTO>;
}