export enum StudentWalletTransactionType {
  // ============================================
  // WALLET CREDITS
  // ============================================

  RECHARGE = "recharge",

  LIVE_SESSION_REFUND = "live_session_refund",

  // ============================================
  // WALLET DEBITS
  // ============================================

  COURSE_PURCHASE = "course_purchase",

  LIVE_SESSION_PURCHASE = "live_session_purchase",

  SUBSCRIPTION_PURCHASE = "subscription_purchase",

  // ============================================
  // FINANCIAL REVERSALS
  // ============================================

  RECHARGE_REVERSAL = "recharge_reversal",
}
