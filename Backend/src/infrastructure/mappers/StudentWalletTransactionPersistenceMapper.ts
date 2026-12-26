import { StudentWalletTransaction } from "../../domain/entities/StudentWalletTransaction";

import { StudentWalletTransactionDocument } from "../database/models/StudentWalletTransactionModel";

export class StudentWalletTransactionPersistenceMapper {
    // ============================================
    // MONGODB DOCUMENT TO DOMAIN ENTITY
    // ============================================

    static toDomain(
        document: StudentWalletTransactionDocument,
    ): StudentWalletTransaction {
        return {
            transactionId: document._id.toString(),

            walletId: document.walletId.toString(),

            userId: document.userId.toString(),

            type: document.type,

            amount: document.amount,

            balanceChange: document.balanceChange,

            balanceBefore: document.balanceBefore,

            balanceAfter: document.balanceAfter,

            referenceId: document.referenceId,

            idempotencyKey: document.idempotencyKey,

            description: document.description,

            currency: document.currency,

            createdAt: document.createdAt,
        };
    }

    // ============================================
    // DOMAIN ENTITY TO PERSISTENCE DATA
    // ============================================

    static toPersistence(
        transaction: StudentWalletTransaction,
    ) {
        return {
            walletId: transaction.walletId,

            userId: transaction.userId,

            type: transaction.type,

            amount: transaction.amount,

            balanceChange: transaction.balanceChange,

            balanceBefore: transaction.balanceBefore,

            balanceAfter: transaction.balanceAfter,

            referenceId: transaction.referenceId,

            idempotencyKey: transaction.idempotencyKey,

            description: transaction.description,

            currency: transaction.currency,
        };
    }
}