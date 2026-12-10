import { Wallet } from "../../entities/Wallet";

export interface IWalletRepository {

    findByUserId(
        userId: string,
    ): Promise<Wallet | null>;

    findById(
        walletId: string,
    ): Promise<Wallet | null>;
}