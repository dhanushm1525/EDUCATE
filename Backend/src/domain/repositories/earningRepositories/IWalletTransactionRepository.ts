import { WalletTransaction } from "../../entities/WalletTransaction";
import { WalletTransactionType } from "../../../shared/enums/WalletTransactionType";

export interface WalletTransactionQuery {
    userId: string;

    type?: WalletTransactionType;

    page: number;
    limit: number;
}

export interface PaginatedWalletTransactions {
    transactions: WalletTransaction[];
    total: number;
}

export interface IWalletTransactionRepository {

    findAll(
        query: WalletTransactionQuery,
    ): Promise<PaginatedWalletTransactions>;

    findByIdempotencyKey(
        idempotencyKey: string,
    ): Promise<WalletTransaction | null>;
}