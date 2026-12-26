export type PaymentStatus =
  | "created"
  | "processing"
  | "paid"
  | "failed"
  | "refunded";

export type EnrollmentStatus =
  | "active"
  | "pending"
  | "cancelled";

export type PaymentMethod = "razorpay" | "wallet";

// ============================================
// COMMON PAYMENT RECORD
// ============================================

export interface CommonPaymentRecord {
  paymentId?: string;

  userId: string;

  courseId: string;

  sourceId?: string;

  sourceType?: "course";

  // ============================================
  // PRICING SNAPSHOT - ALL AMOUNTS IN PAISE
  // ============================================

  originalAmount?: number;

  discountAmount?: number;

  amount: number;

  currency: string;

  // ============================================
  // COUPON INFORMATION
  // ============================================

  couponId?: string;

  couponCode?: string;

  couponRedemptionId?: string;

  // ============================================
  // PAYMENT STATUS
  // ============================================

  status: PaymentStatus;

  failureReason?: string;

  paidAt?: string;

  createdAt: string;

  updatedAt: string;
}

// ============================================
// RAZORPAY PAYMENT RECORD
// ============================================

export interface PaymentRecord extends CommonPaymentRecord {
  paymentMethod?: "razorpay";

  razorpayOrderId: string;

  razorpayPaymentId?: string;
}

// ============================================
// WALLET PAYMENT RECORD
// ============================================

export interface WalletCoursePaymentRecord
  extends CommonPaymentRecord {
  paymentMethod: "wallet";

  walletRequestId: string;

  studentWalletDebit: number;

  teacherWalletDebit: number;

  studentWalletTransactionId?: string;

  teacherWalletTransactionId?: string;

  status: "paid" | "refunded";
}

// ============================================
// COURSE PAYMENT RECORD
// ============================================

export type CoursePaymentRecord =
  | PaymentRecord
  | WalletCoursePaymentRecord;

// ============================================
// PAYMENT ENROLLMENT
// ============================================

export interface PaymentEnrollment {
  enrollmentId?: string;

  userId: string;

  courseId: string;

  status: EnrollmentStatus;

  enrolledAt?: string;

  createdAt: string;

  updatedAt: string;
}

// ============================================
// CREATE RAZORPAY PAYMENT ORDER
// ============================================

export interface CreatePaymentOrderInput {
  couponCode?: string;
}

export interface CreatePaymentOrderResult {
  payment: PaymentRecord;

  razorpayOrderId: string;

  razorpayKeyId: string;

  amount: number;

  currency: string;
}

export interface CreatePaymentOrderResponse {
  success: boolean;

  message: string;

  data: CreatePaymentOrderResult;
}

// ============================================
// VERIFY RAZORPAY PAYMENT
// ============================================

export interface VerifyPaymentInput {
  razorpayOrderId: string;

  razorpayPaymentId: string;

  razorpaySignature: string;
}

export interface VerifyPaymentResult {
  payment: PaymentRecord;

  enrollment: PaymentEnrollment;

  alreadyCompleted: boolean;
}

export interface VerifyPaymentResponse {
  success: boolean;

  message: string;

  data: VerifyPaymentResult;
}

// ============================================
// PURCHASE COURSE WITH WALLET
// ============================================

export interface PurchaseCourseWithWalletInput {
  requestId: string;

  expectedAmount: number;

  couponCode?: string;
}

export interface PurchaseCourseWithWalletResult {
  payment: WalletCoursePaymentRecord;

  enrollment: PaymentEnrollment;

  alreadyCompleted: boolean;
}

export interface PurchaseCourseWithWalletResponse {
  success: boolean;

  message: string;

  data: PurchaseCourseWithWalletResult;
}