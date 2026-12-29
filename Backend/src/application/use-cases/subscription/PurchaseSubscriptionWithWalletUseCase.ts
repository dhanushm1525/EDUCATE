import { IPurchaseSubscriptionWithWalletUseCase } from "../../interfaces/subscription/IPurchaseSubscriptionWithWalletUseCase";

import {
    ISubscriptionPurchaseTransaction,
    WalletSubscriptionPurchaseInput,
    SubscriptionPurchaseResult,
} from "../../interfaces/services/ISubscriptionPurchaseTransaction";

// ============================================
// PURCHASE SUBSCRIPTION WITH WALLET USE CASE
// ============================================

export class PurchaseSubscriptionWithWalletUseCase
    implements IPurchaseSubscriptionWithWalletUseCase {
    constructor(
        private readonly _subscriptionPurchaseTransaction:
            ISubscriptionPurchaseTransaction,
    ) { }

    async execute(
        input: WalletSubscriptionPurchaseInput,
    ): Promise<SubscriptionPurchaseResult> {
        // ============================================
        // EXECUTE ATOMIC WALLET PURCHASE
        // ============================================

        return this._subscriptionPurchaseTransaction.purchaseWithWallet(
            input,
        );
    }
}