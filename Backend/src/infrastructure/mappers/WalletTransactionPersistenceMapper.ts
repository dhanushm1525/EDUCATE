import { WalletTransaction } from "../../domain/entities/WalletTransaction";

import { WalletTransactionDocument } from "../database/models/WalletTransactionModel";

export class WalletTransactionPersistenceMapper {

    static toDomain(
        document: WalletTransactionDocument,
    ): WalletTransaction {
        return {
            transactionId: document._id.toString(),

            walletId: document.walletId.toString(),
            userId: document.userId.toString(),

            type: document.type,

            amount: document.amount,

            availableBalanceChange:
                document.availableBalanceChange,

            pendingBalanceChange:
                document.pendingBalanceChange,

            reservedBalanceChange:
                document.reservedBalanceChange,

            availableBalanceAfter:
                document.availableBalanceAfter,

            pendingBalanceAfter:
                document.pendingBalanceAfter,

            reservedBalanceAfter:
                document.reservedBalanceAfter,

            referenceId:
                document.referenceId.toString(),

            idempotencyKey:
                document.idempotencyKey,

            description: document.description,

            currency: document.currency,

            createdAt: document.createdAt,
        };
    }

    static toPersistence(
        transaction: WalletTransaction,
    ) {
        return {
            walletId: transaction.walletId,
            userId: transaction.userId,

            type: transaction.type,

            amount: transaction.amount,

            availableBalanceChange:
                transaction.availableBalanceChange,

            pendingBalanceChange:
                transaction.pendingBalanceChange,

            reservedBalanceChange:
                transaction.reservedBalanceChange,

            availableBalanceAfter:
                transaction.availableBalanceAfter,

            pendingBalanceAfter:
                transaction.pendingBalanceAfter,

            reservedBalanceAfter:
                transaction.reservedBalanceAfter,

            referenceId: transaction.referenceId,

            idempotencyKey:
                transaction.idempotencyKey,

            description: transaction.description,

            currency: transaction.currency,
        };
    }
}