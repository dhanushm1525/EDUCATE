import { CouponRedemption } from "../../../domain/entities/CouponRedemption";

// ============================================
// WALLET COUPON REDEMPTION INPUT
// ============================================

export interface WalletCouponRedemptionInput {
  // Learner purchasing the course.
  userId: string;

  // Course being purchased.
  courseId: string;

  // Server-generated internal payment ID.
  paymentId: string;

  // Original course amount in paise.
  originalAmount: number;

  // Amount confirmed by the learner during checkout.
  expectedAmount: number;

  // Optional coupon code.
  couponCode?: string;
}

// ============================================
// WALLET COUPON REDEMPTION RESULT
// ============================================

export interface WalletCouponRedemptionResult {
  originalAmount: number;

  discountAmount: number;

  finalAmount: number;

  // Null when a coupon is not applied.
  redemption: CouponRedemption | null;
}

// ============================================
// WALLET COUPON REDEMPTION TRANSACTION CONTRACT
// ============================================

export interface IWalletCouponRedemptionTransaction<TContext> {
  execute(
    input: WalletCouponRedemptionInput,

    context: TContext,
  ): Promise<WalletCouponRedemptionResult>;
}
