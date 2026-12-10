import { PayoutRequest } from "../../../domain/entities/PayoutRequest";

import { Wallet } from "../../../domain/entities/Wallet";

export interface PayoutTransactionResult {

    payout: PayoutRequest;

    wallet: Wallet;

    alreadyCompleted: boolean;
}