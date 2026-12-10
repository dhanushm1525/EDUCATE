import { IWalletRepository } from "../../domain/repositories/earningRepositories/IWalletRepository";

import { Wallet } from "../../domain/entities/Wallet";

import { WalletModel } from "../database/models/WalletModel";

import { WalletPersistenceMapper } from "../mappers/WalletPersistenceMapper";

export class MongoWalletRepository
    implements IWalletRepository {

    async findByUserId(
        userId: string,
    ): Promise<Wallet | null> {

        const document =
            await WalletModel.findOne({
                userId,
            });

        return document
            ? WalletPersistenceMapper.toDomain(
                document,
            )
            : null;
    }

    async findById(
        walletId: string,
    ): Promise<Wallet | null> {

        const document =
            await WalletModel.findById(
                walletId,
            );

        return document
            ? WalletPersistenceMapper.toDomain(
                document,
            )
            : null;
    }
}