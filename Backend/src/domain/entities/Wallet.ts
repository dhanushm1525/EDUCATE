export interface Wallet {
    walletId?: string;

    userId: string;

    // All monetary values are stored in paise.
    availableBalance: number;
    pendingBalance: number;
    reservedBalance: number;

    totalEarned: number;
    totalReversed: number;
    totalWithdrawn: number;

    currency: "INR";

    createdAt: Date;
    updatedAt: Date;
}