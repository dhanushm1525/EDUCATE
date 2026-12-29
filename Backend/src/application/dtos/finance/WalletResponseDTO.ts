export interface WalletResponseDTO {
  walletId: string | null;

  userId: string;

  availableBalance: number;

  pendingBalance: number;

  reservedBalance: number;

  totalEarned: number;

  totalReversed: number;

  totalWithdrawn: number;

  totalSpent: number;

  currency: "INR";
}
