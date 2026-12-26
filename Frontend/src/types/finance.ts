// ============================================
// FINANCIAL STATUS TYPES
// ============================================

export type RevenueSourceType =
  | "course"
  | "live_class";

export type EarningStatus =
  | "pending"
  | "available"
  | "reversed";

export type PayoutStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "paid";

// ============================================
// WALLET TRANSACTION TYPES
// ============================================

export type WalletTransactionType =
  | "earning_credit"
  | "earning_release"
  | "payout_reservation"
  | "payout_release"
  | "payout_settlement"
  | "earning_reversal"
  | "course_purchase"
  | "live_session_purchase"
  | "subscription_purchase";

// ============================================
// PAGINATION
// ============================================

export interface FinancePagination {
  page: number;

  limit: number;

  total: number;

  totalPages: number;
}

export interface FinancePaginationInput {
  page?: number;

  limit?: number;
}

// ============================================
// FINANCIAL SUMMARY
// All monetary amounts are in paise.
// ============================================

export interface FinanceSummary {
  grossRevenue: number;

  totalCommission: number;

  totalTeacherEarnings: number;

  pendingEarnings: number;

  availableEarnings: number;

  totalSales: number;

  currency: "INR";
}

// ============================================
// TEACHER EARNINGS
// ============================================

export interface TeacherEarning {
  earningId: string;

  paymentId: string;

  sourceType: RevenueSourceType;

  sourceId: string;

  teacherId: string;

  learnerId: string;

  grossAmount: number;

  commissionPercentage: number;

  commissionAmount: number;

  teacherAmount: number;

  currency: "INR";

  status: EarningStatus;

  availableAt?: string;

  reversedAt?: string;

  createdAt: string;

  updatedAt: string;
}

export interface TeacherEarningsQuery
  extends FinancePaginationInput {
  sourceType?: RevenueSourceType;

  status?: EarningStatus;
}

export interface AdminEarningsQuery
  extends TeacherEarningsQuery {
  teacherId?: string;
}

export interface TeacherEarningsResult {
  earnings: TeacherEarning[];

  pagination: FinancePagination;
}

// ============================================
// TEACHER WALLET
// ============================================

export interface Wallet {
  walletId: string | null;

  userId: string;

  availableBalance: number;

  pendingBalance: number;

  reservedBalance: number;

  totalEarned: number;

  totalReversed: number;

  totalWithdrawn: number;

  totalSpent: number;

  currency: "INR";
}

// ============================================
// WALLET TRANSACTIONS
// ============================================

export interface WalletTransaction {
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

export interface WalletTransactionsQuery
  extends FinancePaginationInput {
  type?: WalletTransactionType;
}

export interface WalletTransactionsResult {
  transactions: WalletTransaction[];

  pagination: FinancePagination;
}

// ============================================
// PAYOUT REQUESTS
// ============================================

export interface PayoutRequest {
  payoutId: string;

  teacherId: string;

  walletId: string;

  amount: number;

  currency: "INR";

  status: PayoutStatus;

  settlementReference?: string;

  rejectionReason?: string;

  reviewedBy?: string;

  reviewedAt?: string;

  settledBy?: string;

  settledAt?: string;

  createdAt: string;

  updatedAt: string;
}

export interface PayoutRequestsQuery
  extends FinancePaginationInput {
  status?: PayoutStatus;
}

export interface AdminPayoutRequestsQuery
  extends PayoutRequestsQuery {
  teacherId?: string;
}

export interface PayoutRequestsResult {
  payouts: PayoutRequest[];

  pagination: FinancePagination;
}

// ============================================
// PAYOUT OPERATION INPUTS
// ============================================

export interface CreatePayoutRequestInput {
  amount: number;

  requestId: string;
}

export interface RejectPayoutInput {
  rejectionReason: string;
}

export interface SettlePayoutInput {
  settlementReference: string;
}

// ============================================
// PAYOUT OPERATION RESULT
// ============================================

export interface PayoutOperationResult {
  payout: PayoutRequest;

  wallet: Wallet;

  alreadyCompleted: boolean;
}

// ============================================
// GENERIC FINANCIAL API RESPONSE
// ============================================

export interface FinanceApiResponse<T> {
  success: boolean;

  message: string;

  data: T;
}