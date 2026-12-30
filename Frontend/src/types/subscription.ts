// ============================================
// SUBSCRIPTION TYPES
// ============================================

export type SubscriptionBillingPeriod =
    | "monthly"
    | "yearly";

export type SubscriptionPaymentMethod =
    | "razorpay"
    | "wallet";

export type SubscriptionPaymentStatus =
    | "created"
    | "processing"
    | "paid"
    | "failed"
    | "abandoned"
    | "refunded";

export type SubscriptionStatusFilter =
    | "all"
    | "active"
    | "expired";

// ============================================
// SUBSCRIPTION PLAN
// ============================================

export interface SubscriptionPlan {
    planId: string;

    name: string;

    billingPeriod: SubscriptionBillingPeriod;

    // Amount stored in paise.
    price: number;

    currency: "INR";

    isActive: boolean;

    createdAt: string;

    updatedAt: string;
}

// ============================================
// LEARNER SUBSCRIPTION
// ============================================

export interface Subscription {
    subscriptionId: string;

    userId: string;

    latestPlanId: string;

    startedAt: string;

    expiresAt: string;

    lastPaymentId: string;

    createdAt: string;

    updatedAt: string;
}

// ============================================
// CURRENT SUBSCRIPTION
// ============================================

export interface MySubscriptionResult {
    subscription: Subscription | null;

    isPremium: boolean;

    // Null means unlimited AI questions.
    dailyAiQuestionLimit: number | null;
}

// ============================================
// SAVE SUBSCRIPTION PLAN
// ============================================

export interface SaveSubscriptionPlanInput {
    price: number;

    isActive: boolean;
}

// ============================================
// CREATE RAZORPAY ORDER
// ============================================

export interface CreateSubscriptionOrderInput {
    planId: string;

    expectedAmount: number;
}

export interface CreateSubscriptionOrderResult {
    paymentId: string;

    planId: string;

    razorpayOrderId: string;

    amount: number;

    currency: string;

    keyId: string;
}

// ============================================
// VERIFY RAZORPAY PAYMENT
// ============================================

export interface VerifySubscriptionPaymentInput {
    razorpayOrderId: string;

    razorpayPaymentId: string;

    razorpaySignature: string;
}

// ============================================
// PURCHASE WITH WALLET
// ============================================

export interface PurchaseSubscriptionWithWalletInput {
    planId: string;

    requestId: string;

    expectedAmount: number;
}

// ============================================
// COMPLETED SUBSCRIPTION PAYMENT
// ============================================

export interface SubscriptionPurchasePayment {
    paymentId: string;

    userId: string;

    sourceType: "subscription";

    sourceId: string;

    subscriptionBillingPeriod: SubscriptionBillingPeriod;

    paymentMethod?: SubscriptionPaymentMethod;

    amount: number;

    currency: string;

    status: SubscriptionPaymentStatus;

    razorpayOrderId?: string;

    razorpayPaymentId?: string;

    walletRequestId?: string;

    studentWalletDebit?: number;

    teacherWalletDebit?: number;

    paidAt?: string;

    createdAt: string;

    updatedAt: string;
}

// ============================================
// PURCHASE RESULT
// ============================================

export interface SubscriptionPurchaseResult {
    payment: SubscriptionPurchasePayment;

    subscription: Subscription;

    alreadyCompleted: boolean;
}

// ============================================
// PAGINATION
// ============================================

export interface SubscriptionPagination {
    page: number;

    limit: number;

    total: number;

    totalPages: number;
}

// ============================================
// SUBSCRIPTION PAYMENT HISTORY
// ============================================

export interface SubscriptionPaymentHistoryItem {
    paymentId: string;

    planId: string;

    billingPeriod: SubscriptionBillingPeriod;

    paymentMethod: SubscriptionPaymentMethod;

    amount: number;

    currency: string;

    status: SubscriptionPaymentStatus;

    requiresRefundReconciliation: boolean;

    paidAt?: string;

    createdAt: string;
}

export interface SubscriptionPaymentHistoryResult {
    payments: SubscriptionPaymentHistoryItem[];

    pagination: SubscriptionPagination;
}

export interface SubscriptionPaymentHistoryQuery {
    page: number;

    limit: number;
}

// ============================================
// PAYMENT RECOVERY AND CANCELLATION
// ============================================

export type SubscriptionPaymentRecoveryStatus =
    | "paid"
    | "pending"
    | "cancelled"
    | "refunded"
    | "unresolved";

export interface RefreshSubscriptionPaymentResult {
    paymentId: string;

    status: SubscriptionPaymentRecoveryStatus;

    recovered: boolean;
}

// ============================================
// ADMIN SUBSCRIPTION LIST
// ============================================

export interface AdminSubscriptionItem
    extends Subscription {
    learnerName: string | null;

    learnerEmail: string | null;

    latestPlanName: string | null;

    billingPeriod: SubscriptionBillingPeriod | null;

    isPremium: boolean;
}

export interface AdminSubscriptionsQuery {
    page: number;

    limit: number;

    status?: SubscriptionStatusFilter;
}

export interface AdminSubscriptionsResult {
    subscriptions: AdminSubscriptionItem[];

    pagination: SubscriptionPagination;
}

// ============================================
// API RESPONSE
// ============================================

export interface SubscriptionApiResponse<T> {
    success: boolean;

    message: string;

    data: T;
}