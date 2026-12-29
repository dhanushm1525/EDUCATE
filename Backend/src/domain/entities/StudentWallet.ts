export interface StudentWallet {
  walletId?: string;

  userId: string;

  // ============================================
  // AVAILABLE WALLET BALANCE
  // ============================================

  availableBalance: number;

  // ============================================
  // LIFETIME FINANCIAL TOTALS
  // ============================================

  totalRecharged: number;

  totalRefunded: number;

  totalSpent: number;

  totalRechargeReversed: number;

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
export interface StudentWallet {
  walletId?: string;

  userId: string;

  // ============================================
  // AVAILABLE WALLET BALANCE
  // ============================================

  availableBalance: number;

  // ============================================
  // LIFETIME FINANCIAL TOTALS
  // ============================================

  totalRecharged: number;

  totalRefunded: number;

  totalSpent: number;

  totalRechargeReversed: number;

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
