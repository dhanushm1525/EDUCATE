import {
    WalletTransactionsInput,
    WalletTransactionsResponseDTO,
} from "../../dtos/finance/WalletTransactionsResponseDTO";

export interface IGetTeacherWalletTransactionsUseCase {

    execute(
        teacherId: string,
        input: WalletTransactionsInput,
    ): Promise<WalletTransactionsResponseDTO>;
}