import {
  WalletSubscriptionPurchaseInput,
  SubscriptionPurchaseResult,
} from "../services/ISubscriptionPurchaseTransaction";

// ============================================
// PURCHASE SUBSCRIPTION WITH WALLET USE CASE
// ============================================

export interface IPurchaseSubscriptionWithWalletUseCase {
  execute(
    input: WalletSubscriptionPurchaseInput,
  ): Promise<SubscriptionPurchaseResult>;
}