import { WalletResponseDTO } from "../../dtos/finance/WalletResponseDTO";

export interface IGetTeacherWalletUseCase {

    execute(
        teacherId: string,
    ): Promise<WalletResponseDTO>;
}