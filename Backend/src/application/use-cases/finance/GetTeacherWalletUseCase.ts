import { IWalletRepository } from "../../../domain/repositories/earningRepositories/IWalletRepository";

import { IGetTeacherWalletUseCase } from "../../interfaces/finance/IGetTeacherWalletUseCase";

import { WalletResponseDTO } from "../../dtos/finance/WalletResponseDTO";

import { FinanceResponseMapper } from "../../mappers/FinanceResponseMapper";

export class GetTeacherWalletUseCase
    implements IGetTeacherWalletUseCase {

    constructor(
        private readonly _walletRepository: IWalletRepository,
    ) { }

    async execute(
        teacherId: string,
    ): Promise<WalletResponseDTO> {

        const wallet =
            await this._walletRepository
                .findByUserId(teacherId);

        if (!wallet) {
            return FinanceResponseMapper
                .toEmptyWalletDTO(teacherId);
        }

        return FinanceResponseMapper.toWalletDTO(
            wallet,
        );
    }
}