// ============================================
// STUDENT WALLET TRANSACTION TYPE
// ============================================

export type StudentWalletTransactionType =
  | "recharge"
  | "live_session_refund"
  | "course_purchase"
  | "live_session_purchase"
  | "subscription_purchase"
  | "recharge_reversal";

// ============================================
// STUDENT WALLET RECHARGE STATUS
// ============================================

export type StudentWalletRechargeStatus =
  | "initiated"
  | "order_created"
  | "credited"
  | "failed"
  | "reconciliation_required";

// ============================================
// STUDENT WALLET
// All monetary amounts are stored in paise.
// ============================================

export interface StudentWallet {
  walletId: string;

  availableBalance: number;

  totalRecharged: number;

  totalRefunded: number;

  totalSpent: number;

  totalRechargeReversed: number;

  currency: "INR";

  createdAt: string;

  updatedAt: string;
}

// ============================================
// STUDENT WALLET TRANSACTION
// ============================================

export interface StudentWalletTransaction {
  transactionId: string;

  type: StudentWalletTransactionType;

  amount: number;

  balanceChange: number;

  balanceBefore: number;

  balanceAfter: number;

  referenceId: string;

  description: string;

  currency: "INR";

  createdAt: string;
}

// ============================================
// WALLET TRANSACTION HISTORY QUERY
// ============================================

export interface StudentWalletTransactionsQuery {
  page?: number;

  limit?: number;

  type?: StudentWalletTransactionType;

  fromDate?: string;

  toDate?: string;
}

// ============================================
// WALLET TRANSACTION HISTORY RESULT
// ============================================

export interface StudentWalletTransactionsResult {
  transactions: StudentWalletTransaction[];

  total: number;

  page: number;

  limit: number;

  totalPages: number;
}

// ============================================
// CREATE RECHARGE ORDER INPUT
// ============================================

export interface CreateStudentWalletRechargeOrderInput {
  amount: number;

  requestId: string;
}

// ============================================
// RECHARGE CHECKOUT RESULT
// ============================================

export interface StudentWalletRechargeCheckoutResult {
  rechargeId: string;

  requestId: string;

  status: "order_created";

  razorpayOrderId: string;

  razorpayKeyId: string;

  amount: number;

  currency: "INR";
}

// ============================================
// ALREADY CREDITED RECHARGE RESULT
// ============================================

export interface StudentWalletRechargeCreditedResult {
  rechargeId: string;

  requestId: string;

  status: "credited";

  walletTransactionId: string;

  amount: number;

  currency: "INR";

  creditedAt: string;
}

// ============================================
// RECHARGE ORDER RESULT
// ============================================

export type StudentWalletRechargeOrderResult =
  | StudentWalletRechargeCheckoutResult
  | StudentWalletRechargeCreditedResult;

// ============================================
// VERIFY RECHARGE PAYMENT INPUT
// ============================================

export interface VerifyStudentWalletRechargeInput {
  rechargeId: string;

  razorpayOrderId: string;

  razorpayPaymentId: string;

  razorpaySignature: string;
}

// ============================================
// RECHARGE VERIFICATION RESULT
// ============================================

export interface StudentWalletRechargeVerificationResult {
  rechargeId: string;

  status: "credited";

  amount: number;

  currency: "INR";

  razorpayPaymentId: string;

  wallet: StudentWallet;

  transaction: StudentWalletTransaction;

  alreadyCredited: boolean;

  creditedAt: string;
}

// ============================================
// GENERIC STUDENT WALLET API RESPONSE
// ============================================

export interface StudentWalletApiResponse<T> {
  success: boolean;

  message: string;

  data: T;
}