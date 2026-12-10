import { WalletTransactionType } from "../../../shared/enums/WalletTransactionType";

import {
    FinancePaginationDTO,
    FinancePaginationInput,
} from "./FinancePaginationDTO";

export interface WalletTransactionsInput
    extends FinancePaginationInput {

    type?: WalletTransactionType;
}

export interface WalletTransactionResponseDTO {
    transactionId: string;

    walletId: string;
    userId: string;

    type: WalletTransactionType;

    amount: number;

    availableBalanceChange: number;
    pendingBalanceChange: number;
    reservedBalanceChange: number;

    availableBalanceAfter: number;
    pendingBalanceAfter: number;
    reservedBalanceAfter: number;

    referenceId: string;

    description: string;

    currency: "INR";

    createdAt: string;
}

export interface WalletTransactionsResponseDTO {
    transactions: WalletTransactionResponseDTO[];

    pagination: FinancePaginationDTO;
}