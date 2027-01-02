import { MongoUserRepository } from "../repositories/MongoUserRepository";
import { MongoCourseRepository } from "../repositories/MongoCourseRepository";
import { MongoCategoryRepository } from "../repositories/MongoCategoryRepository";
import { MongoChapterRepository } from "../repositories/MongoChapterRepository";
import { MongoLessonRepository } from "../repositories/MongoLessonRepository";
import { MongoTeacherApplicationRepository } from "../repositories/MongoTeacherApplicationRepository";
import { MongoEnrollmentRepository } from "../repositories/MongoEnrollmentRepository";
import { MongoAssignmentSubmissionRepository } from "../repositories/MongoAssignmentSubmissionRepository";
import { MongoCourseProgressRepository } from "../repositories/MongoCourseProgressRepository";
import { MongoAssignmentRepository } from "../repositories/MongoAssignmentRepository";
import { MongoWrittenAssignmentRepository } from "../repositories/MongoWrittenAssignmentRepository";
import { MongoWrittenAssignmentSubmissionRepository } from "../repositories/MongoWrittenAssignmentSubmissionRepository";
import { MongoPaymentRepository } from "../repositories/MongoPaymentRepository";
import { MongoReviewRepository } from "../repositories/MongoReviewRepository";
import { MongoWishlistRepository } from "../repositories/MongoWishlistRepository";
import { MongoCouponRepository } from "../repositories/MongoCouponRepository";
import { MongoCouponRedemptionRepository } from "../repositories/MongoCouponRedemptionRepository";
import { MongoTeacherEarningRepository } from "../repositories/MongoTeacherEarningRepository";
import { MongoWalletRepository } from "../repositories/MongoWalletRepository";
import { MongoWalletTransactionRepository } from "../repositories/MongoWalletTransactionRepository";
import { MongoPayoutRequestRepository } from "../repositories/MongoPayoutRequestRepository";
import { MongoLiveSessionRepository } from "../repositories/MongoLiveSessionRepository";
import { MongoLiveSessionBookingRepository } from "../repositories/MongoLiveSessionBookingRepository";
import { MongoLiveSessionAttendanceRepository } from "../repositories/MongoLiveSessionAttendanceRepository";
import { MongoAttendanceIntervalRepository } from "../repositories/MongoAttendanceIntervalRepository";
import { MongoRefundRepository } from "../repositories/MongoRefundRepository";
import { MongoLiveSessionCheckoutIntentRepository } from "../repositories/MongoLiveSessionCheckoutIntentRepository";

import { MongoLiveSessionScheduleGuard } from "../services/MongoLiveSessionScheduleGuard";

import { MongoCertificateRepository } from "../repositories/MongoCertificateRepository";

import { MongoSubscriptionPlanRepository } from "../repositories/MongoSubscriptionPlanRepository";

import { MongoSubscriptionRepository } from "../repositories/MongoSubscriptionRepository";

import { MongoKnowledgeChunkRepository, } from "../repositories/MongoKnowledgeChunkRepository";

// ============================================
// USER & COURSE REPOSITORIES
// ============================================

export const userRepository =
  new MongoUserRepository();

export const courseRepository =
  new MongoCourseRepository();

export const categoryRepository =
  new MongoCategoryRepository();

export const chapterRepository =
  new MongoChapterRepository();

export const lessonRepository =
  new MongoLessonRepository();

export const teacherApplicationRepository =
  new MongoTeacherApplicationRepository();

export const enrollmentRepository =
  new MongoEnrollmentRepository();

export const paymentRepository =
  new MongoPaymentRepository();

export const assignmentSubmissionRepository =
  new MongoAssignmentSubmissionRepository();

export const courseProgressRepository =
  new MongoCourseProgressRepository();

export const assignmentRepository =
  new MongoAssignmentRepository();

export const writtenAssignmentRepository =
  new MongoWrittenAssignmentRepository();

export const writtenAssignmentSubmissionRepository =
  new MongoWrittenAssignmentSubmissionRepository();

export const reviewRepository =
  new MongoReviewRepository();

export const wishlistRepository =
  new MongoWishlistRepository();

export const couponRepository =
  new MongoCouponRepository();

export const couponRedemptionRepository =
  new MongoCouponRedemptionRepository();

// ============================================
// FINANCIAL REPOSITORIES
// ============================================

export const teacherEarningRepository =
  new MongoTeacherEarningRepository();

export const walletRepository =
  new MongoWalletRepository();

export const walletTransactionRepository =
  new MongoWalletTransactionRepository();

export const payoutRequestRepository =
  new MongoPayoutRequestRepository();

// ============================================
// LIVE SESSION REPOSITORIES
// ============================================

const liveSessionScheduleGuard =
  new MongoLiveSessionScheduleGuard();

export const liveSessionRepository =
  new MongoLiveSessionRepository(
    liveSessionScheduleGuard,
  );

export const liveSessionBookingRepository =
  new MongoLiveSessionBookingRepository();

export const liveSessionAttendanceRepository =
  new MongoLiveSessionAttendanceRepository();

export const attendanceIntervalRepository =
  new MongoAttendanceIntervalRepository();

export const liveSessionCheckoutIntentRepository =
  new MongoLiveSessionCheckoutIntentRepository();

// ============================================
// REFUND REPOSITORY
// ============================================

export const refundRepository =
  new MongoRefundRepository();

// ============================================
// CERTIFICATE REPOSITORY
// ============================================

export const certificateRepository =
  new MongoCertificateRepository();

// ============================================
// SUBSCRIPTION REPOSITORIES
// ============================================

export const subscriptionPlanRepository =
  new MongoSubscriptionPlanRepository();

export const subscriptionRepository =
  new MongoSubscriptionRepository();

// ============================================
// AI KNOWLEDGE REPOSITORY
// ============================================

export const knowledgeChunkRepository =
  new MongoKnowledgeChunkRepository();