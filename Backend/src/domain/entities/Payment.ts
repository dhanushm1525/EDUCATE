import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";

import { PaymentMethod } from "../../shared/enums/PaymentMethod";

import { SubscriptionBillingPeriod } from "./SubscriptionPlan";

// ============================================
// PAYMENT STATUS
// ============================================

export enum PaymentStatus {
  CREATED = "created",
  PROCESSING = "processing",
  PAID = "paid",
  FAILED = "failed",
  ABANDONED = "abandoned",
  REFUNDED = "refunded",
}

// ============================================
// COMMON PAYMENT PROPERTIES
// ============================================

export interface CommonPaymentProperties {
  paymentId?: string;

  userId: string;

  sourceId: string;

  // Pricing snapshot in paise.

  originalAmount?: number;

  discountAmount?: number;

  amount: number;

  currency: string;

  status: PaymentStatus;

  failureReason?: string;

  paidAt?: Date;

  // ============================================
  // ABANDONED PAYMENT RECONCILIATION
  // ============================================

  abandonedAt?: Date;

  nextAbandonedReconciliationAt?: Date;

  createdAt: Date;

  updatedAt: Date;
}

// ============================================
// RAZORPAY PAYMENT DETAILS
// ============================================

export interface RazorpayPaymentDetails {
  // Optional for compatibility with legacy records.

  paymentMethod?: PaymentMethod.RAZORPAY;

  razorpayOrderId: string;

  razorpayPaymentId?: string;

  // Razorpay payments do not contain wallet deductions.

  walletRequestId?: never;

  studentWalletDebit?: never;

  teacherWalletDebit?: never;

  studentWalletTransactionId?: never;

  teacherWalletTransactionId?: never;
}

// ============================================
// WALLET PAYMENT DETAILS
// ============================================

export interface WalletPaymentDetails {
  paymentMethod: PaymentMethod.WALLET;

  // Unique request identity for payment retries.

  walletRequestId: string;

  // Purchase allocation in paise.

  studentWalletDebit: number;

  teacherWalletDebit: number;

  // Corresponding wallet ledger references.

  studentWalletTransactionId?: string;

  teacherWalletTransactionId?: string;

  // Wallet payments do not use Razorpay.

  razorpayOrderId?: never;

  razorpayPaymentId?: never;
}

// ============================================
// SUPPORTED PAYMENT METHODS
// ============================================

export type PaymentMethodDetails =
  | RazorpayPaymentDetails
  | WalletPaymentDetails;

// ============================================
// BASE PAYMENT
// ============================================

export type BasePayment =
  CommonPaymentProperties & PaymentMethodDetails;

// ============================================
// COURSE PAYMENT DETAILS
// ============================================

export interface CoursePaymentDetails {
  sourceType: RevenueSourceType.COURSE;

  courseId: string;

  couponId?: string;

  couponCode?: string;

  couponRedemptionId?: string;

  // Course payments do not contain live session references.

  liveSessionId?: never;

  bookingId?: never;

  reservationAttemptId?: never;

  // Course payments do not contain subscription details.

  subscriptionBillingPeriod?: never;
}

// ============================================
// LIVE SESSION PAYMENT DETAILS
// ============================================

export interface LiveSessionPaymentDetails {
  sourceType: RevenueSourceType.LIVE_CLASS;

  liveSessionId: string;

  bookingId: string;

  reservationAttemptId: string;

  // Live session payments do not contain course references.

  courseId?: never;

  couponId?: never;

  couponCode?: never;

  couponRedemptionId?: never;

  // Live session payments do not contain subscription details.

  subscriptionBillingPeriod?: never;
}

// ============================================
// SUBSCRIPTION PAYMENT DETAILS
// ============================================

export interface SubscriptionPaymentDetails {
  sourceType: RevenueSourceType.SUBSCRIPTION;

  // sourceId references the subscription plan.
  //
  // Billing period is preserved as a purchase snapshot.

  subscriptionBillingPeriod: SubscriptionBillingPeriod;

  // Subscription payments do not contain course references.

  courseId?: never;

  couponId?: never;

  couponCode?: never;

  couponRedemptionId?: never;

  // Subscription payments do not contain live session references.

  liveSessionId?: never;

  bookingId?: never;

  reservationAttemptId?: never;
}

// ============================================
// COURSE PAYMENT
// ============================================

export type CoursePayment =
  BasePayment & CoursePaymentDetails;

// ============================================
// LIVE SESSION PAYMENT
// ============================================

export type LiveSessionPayment =
  BasePayment & LiveSessionPaymentDetails;

// ============================================
// SUBSCRIPTION PAYMENT
// ============================================

export type SubscriptionPayment =
  BasePayment & SubscriptionPaymentDetails;

// ============================================
// PAYMENT TYPES BY METHOD
// ============================================

export type RazorpayCoursePayment =
  CommonPaymentProperties &
  RazorpayPaymentDetails &
  CoursePaymentDetails;

export type WalletCoursePayment =
  CommonPaymentProperties &
  WalletPaymentDetails &
  CoursePaymentDetails;

export type RazorpayLiveSessionPayment =
  CommonPaymentProperties &
  RazorpayPaymentDetails &
  LiveSessionPaymentDetails;

export type WalletLiveSessionPayment =
  CommonPaymentProperties &
  WalletPaymentDetails &
  LiveSessionPaymentDetails;

export type RazorpaySubscriptionPayment =
  CommonPaymentProperties &
  RazorpayPaymentDetails &
  SubscriptionPaymentDetails;

export type WalletSubscriptionPayment =
  CommonPaymentProperties &
  WalletPaymentDetails &
  SubscriptionPaymentDetails;

// ============================================
// GENERALIZED PAYMENT ENTITY
// ============================================

export type Payment =
  | CoursePayment
  | LiveSessionPayment
  | SubscriptionPayment;

export type RazorpayPayment =
  | RazorpayCoursePayment
  | RazorpayLiveSessionPayment
  | RazorpaySubscriptionPayment;

export type WalletPayment =
  | WalletCoursePayment
  | WalletLiveSessionPayment
  | WalletSubscriptionPayment;