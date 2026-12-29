export interface Wallet {
  walletId?: string;

  userId: string;

  // ============================================
  // WALLET BALANCES
  // All monetary values are stored in paise.
  // ============================================

  availableBalance: number;

  pendingBalance: number;

  reservedBalance: number;

  // ============================================
  // LIFETIME FINANCIAL TOTALS
  // ============================================

  totalEarned: number;

  totalReversed: number;

  totalWithdrawn: number;

  // Optional for compatibility with existing wallets.
  totalSpent?: number;

  // ============================================
  // CURRENCY
  // ============================================

  currency: "INR";

  // ============================================
  // TIMESTAMPS
  // ============================================

  createdAt: Date;

  updatedAt: Date;
}
