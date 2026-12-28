import { Enrollment } from "../../../domain/entities/Enrollment";

import { WalletCoursePayment } from "../../../domain/entities/Payment";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

// ============================================
// WALLET COURSE ENROLLMENT INPUT
// ============================================

export interface WalletCourseEnrollmentInput {
  userId: string;

  courseId: string;

  requestId: string;

  couponCode?: string;

  // Amount displayed during checkout, in paise.
  // The server independently verifies this amount.

  expectedAmount: number;
}

// ============================================
// WALLET COURSE ENROLLMENT RESULT
// ============================================

export interface WalletCourseEnrollmentResult {
  payment: WalletCoursePayment;

  enrollment: Enrollment;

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

// ============================================
// EXISTING COURSE PAYMENT CONFLICT
// ============================================

export class ExistingCoursePaymentError extends AppError {
  constructor() {
    super(
      "An existing payment for this course must be resolved before making another purchase",
      HttpStatusCode.CONFLICT,
    );
  }
}