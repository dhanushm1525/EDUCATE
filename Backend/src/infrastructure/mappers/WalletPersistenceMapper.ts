import { Wallet } from "../../domain/entities/Wallet";

import { WalletDocument } from "../database/models/WalletModel";

export class WalletPersistenceMapper {

    static toDomain(
        document: WalletDocument,
    ): Wallet {
        return {
            walletId: document._id.toString(),

            userId: document.userId.toString(),

            availableBalance:
                document.availableBalance,

            pendingBalance:
                document.pendingBalance,

            reservedBalance:
                document.reservedBalance,

            totalEarned: document.totalEarned,

            totalReversed: document.totalReversed,

            totalWithdrawn: document.totalWithdrawn,

            currency: document.currency,

            createdAt: document.createdAt,
            updatedAt: document.updatedAt,
        };
    }

    static toPersistence(wallet: Wallet) {
        return {
            userId: wallet.userId,

            availableBalance:
                wallet.availableBalance,

            pendingBalance:
                wallet.pendingBalance,

            reservedBalance:
                wallet.reservedBalance,

            totalEarned: wallet.totalEarned,

            totalReversed: wallet.totalReversed,

            totalWithdrawn: wallet.totalWithdrawn,

            currency: wallet.currency,
        };
    }
}