import { Enrollment } from "../../../domain/entities/Enrollment";

import { WalletCoursePayment } from "../../../domain/entities/Payment";

// ============================================
// WALLET COURSE ENROLLMENT INPUT
// ============================================

export interface WalletCourseEnrollmentInput {
  // Authenticated learner ID.
  userId: string;

  // Course being purchased.
  courseId: string;

  // Unique request ID for duplicate purchase protection.
  requestId: string;

  // Optional coupon applied during checkout.
  couponCode?: string;

  // Amount displayed to the user during checkout.
  // The server must independently calculate and verify it.
  // Stored as an integer in paise.
  expectedAmount: number;
}

// ============================================
// WALLET COURSE ENROLLMENT RESULT
// ============================================

export interface WalletCourseEnrollmentResult {
  // Completed internal wallet payment.
  payment: WalletCoursePayment;

  // Activated course enrollment.
  enrollment: Enrollment;

  // Indicates whether the request was already completed.
  alreadyCompleted: boolean;
}

// ============================================
// WALLET COURSE ENROLLMENT TRANSACTION CONTRACT
// ============================================

export interface IWalletCourseEnrollmentTransaction {
  execute(
    input: WalletCourseEnrollmentInput,
  ): Promise<WalletCourseEnrollmentResult>;
}