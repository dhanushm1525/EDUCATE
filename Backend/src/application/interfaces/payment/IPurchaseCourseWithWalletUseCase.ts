import {
  WalletCourseEnrollmentInput,
  WalletCourseEnrollmentResult,
} from "../services/IWalletCourseEnrollmentTransaction";

// ============================================
// PURCHASE COURSE WITH WALLET USE CASE
// ============================================

export interface IPurchaseCourseWithWalletUseCase {
  execute(
    input: WalletCourseEnrollmentInput,
  ): Promise<WalletCourseEnrollmentResult>;
}