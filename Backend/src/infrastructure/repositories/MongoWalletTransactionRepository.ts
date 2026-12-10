import {
    IWalletTransactionRepository,
    WalletTransactionQuery,
    PaginatedWalletTransactions,
} from "../../domain/repositories/earningRepositories/IWalletTransactionRepository";

import { WalletTransaction } from "../../domain/entities/WalletTransaction";

import { WalletTransactionType } from "../../shared/enums/WalletTransactionType";

import { WalletTransactionModel } from "../database/models/WalletTransactionModel";

import { WalletTransactionPersistenceMapper } from "../mappers/WalletTransactionPersistenceMapper";

export class MongoWalletTransactionRepository
    implements IWalletTransactionRepository {

    async findAll(
        query: WalletTransactionQuery,
    ): Promise<PaginatedWalletTransactions> {

        const filter: {
            userId: string;
            type?: WalletTransactionType;
        } = {
            userId: query.userId,
        };

        if (query.type) {
            filter.type = query.type;
        }

        const skip =
            (query.page - 1) * query.limit;

        const [documents, total] = await Promise.all([
            WalletTransactionModel.find(filter)
                .sort({
                    createdAt: -1,
                    _id: -1,
                })
                .skip(skip)
                .limit(query.limit),

            WalletTransactionModel.countDocuments(
                filter,
            ),
        ]);

        return {
            transactions: documents.map(
                WalletTransactionPersistenceMapper.toDomain,
            ),

            total,
        };
    }

    async findByIdempotencyKey(
        idempotencyKey: string,
    ): Promise<WalletTransaction | null> {

        const document =
            await WalletTransactionModel.findOne({
                idempotencyKey,
            });

        return document
            ? WalletTransactionPersistenceMapper.toDomain(
                document,
            )
            : null;
    }
}