import { ClientSession } from "mongoose";

import { WalletDocument } from "../database/models/WalletModel";

import { WalletPayoutBalanceChanges } from "../../domain/policies/WalletPayoutPolicy";

import { WalletTransactionType } from "../../shared/enums/WalletTransactionType";

export interface PayoutWalletMutationInput {

    wallet: WalletDocument;

    changes: WalletPayoutBalanceChanges;

    payoutId: string;

    amount: number;

    type: WalletTransactionType.PAYOUT_RESERVATION
        | WalletTransactionType.PAYOUT_RELEASE
        | WalletTransactionType.PAYOUT_SETTLEMENT;

    idempotencyKey: string;

    description: string;
}

export interface IMongoPayoutWalletService {

    execute(
        input: PayoutWalletMutationInput,
        session: ClientSession,
    ): Promise<WalletDocument>;
}