import { Wallet } from "../../domain/entities/Wallet";

import { WalletDocument } from "../database/models/WalletModel";

export class WalletPersistenceMapper {
  // ============================================
  // MAP DATABASE DOCUMENT TO DOMAIN ENTITY
  // ============================================

  static toDomain(document: WalletDocument): Wallet {
    return {
      walletId: document._id.toString(),

      userId: document.userId.toString(),

      // ============================================
      // WALLET BALANCES
      // ============================================

      availableBalance: document.availableBalance,

      pendingBalance: document.pendingBalance,

      reservedBalance: document.reservedBalance,

      // ============================================
      // LIFETIME FINANCIAL TOTALS
      // ============================================

      totalEarned: document.totalEarned,

      totalReversed: document.totalReversed,

      totalWithdrawn: document.totalWithdrawn,

      totalSpent:
        document.totalSpent === undefined
          ? 0
          : document.totalSpent,

      // ============================================
      // CURRENCY AND TIMESTAMPS
      // ============================================

      currency: document.currency,

      createdAt: document.createdAt,

      updatedAt: document.updatedAt,
    };
  }

  // ============================================
  // MAP DOMAIN ENTITY TO DATABASE DOCUMENT
  // ============================================

  static toPersistence(wallet: Wallet) {
    return {
      userId: wallet.userId,

      // ============================================
      // WALLET BALANCES
      // ============================================

      availableBalance: wallet.availableBalance,

      pendingBalance: wallet.pendingBalance,

      reservedBalance: wallet.reservedBalance,

      // ============================================
      // LIFETIME FINANCIAL TOTALS
      // ============================================

      totalEarned: wallet.totalEarned,

      totalReversed: wallet.totalReversed,

      totalWithdrawn: wallet.totalWithdrawn,

      totalSpent:
        wallet.totalSpent === undefined
          ? 0
          : wallet.totalSpent,

      currency: wallet.currency,
    };
  }
}