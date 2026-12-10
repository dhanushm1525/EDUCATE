import { WalletTransactionType } from "../../shared/enums/WalletTransactionType";

export interface WalletTransaction {
    transactionId?: string;

    walletId: string;
    userId: string;

    type: WalletTransactionType;

    // Positive transaction amount in paise.
    amount: number;

    // Signed balance changes in paise.
    availableBalanceChange: number;
    pendingBalanceChange: number;
    reservedBalanceChange: number;

    // Balance snapshots after the transaction.
    availableBalanceAfter: number;
    pendingBalanceAfter: number;
    reservedBalanceAfter: number;

    referenceId: string;

    idempotencyKey: string;

    description: string;

    currency: "INR";

    createdAt: Date;
}