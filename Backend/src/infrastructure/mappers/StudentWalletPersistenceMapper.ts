import { StudentWallet } from "../../domain/entities/StudentWallet";

import { StudentWalletDocument } from "../database/models/StudentWalletModel";

export class StudentWalletPersistenceMapper {
    // ============================================
    // MONGODB DOCUMENT TO DOMAIN ENTITY
    // ============================================

    static toDomain(
        document: StudentWalletDocument,
    ): StudentWallet {
        return {
            walletId: document._id.toString(),

            userId: document.userId.toString(),

            availableBalance:
                document.availableBalance,

            totalRecharged:
                document.totalRecharged,

            totalRefunded:
                document.totalRefunded,

            totalSpent:
                document.totalSpent,

            totalRechargeReversed:
                document.totalRechargeReversed,

            currency: document.currency,

            createdAt: document.createdAt,

            updatedAt: document.updatedAt,
        };
    }

    // ============================================
    // DOMAIN ENTITY TO PERSISTENCE DATA
    // ============================================

    static toPersistence(wallet: StudentWallet) {
        return {
            userId: wallet.userId,

            availableBalance:
                wallet.availableBalance,

            totalRecharged:
                wallet.totalRecharged,

            totalRefunded:
                wallet.totalRefunded,

            totalSpent:
                wallet.totalSpent,

            totalRechargeReversed:
                wallet.totalRechargeReversed,

            currency: wallet.currency,
        };
    }
}