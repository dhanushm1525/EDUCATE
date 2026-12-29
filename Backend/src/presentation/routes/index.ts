import { Router } from "express";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";
import type { RouteDependencies } from "./routeDependencies";
import { createAuthRoutes } from "./authRoutes";
import { createUserRoutes } from "./userRoutes";
import { createStorageRoutes } from "./storageRoutes";
import { createCourseRoutes } from "./courseRoutes";
import { createCategoryRoutes } from "./categoryRoutes";
import { createChapterRoutes } from "./chapterRoutes";
import { createLessonRoutes } from "./lessonRoutes";
import { createTeacherApplicationRoutes } from "./teacherApplicationRoutes";
import { createAssignmentRoutes } from "./assingmentRoutes";
import { createEnrollmentRoutes } from "./enrollmentRoutes";
import { createAdminUserRoutes } from "./adminUserRoutes";
import { createCourseProgressRoutes } from "./courseProgressRoutes";
import { createWrittenAssignmentRoutes } from "./writtenAssignmentRoutes";
import { createPaymentRoutes } from "./paymentRoutes";
import { createReviewRoutes } from "./reviewRoutes";
import { createWishlistRoutes } from "./wishlistRoutes";
import { createAdminCouponRoutes } from "./adminCouponRoutes";
import { createCouponRoutes } from "./couponRoutes";
import { createTeacherFinanceRoutes } from "./teacherFinanceRoutes";
import { createAdminFinanceRoutes } from "./adminFinanceRoutes";
import { createStudentWalletRoutes } from "./studentWalletRoutes";
import { createTeacherLiveSessionRoutes } from "./teacherLiveSessionRoutes";
import { createPublicLiveSessionRoutes } from "./publicLiveSessionRoutes";
import { createLiveSessionBookingRoutes } from "./liveSessionBookingRoutes";
import { createAdminLiveSessionSettlementRoutes } from "./adminLiveSessionSettlementRoutes";
import { createCertificateRoutes } from "./certificateRoutes";
import { createRefundRoutes } from "./refundRoutes";
import { createSubscriptionRoutes } from "./subscriptionRoutes";

// ============================================
// API ROUTER
// ============================================

export const createApiRouter = (dependencies: RouteDependencies) => {
  const router = Router();

  // ============================================
  // HEALTH CHECK
  // ============================================

  router.get("/health", (_req, res) => {
    return res.status(HttpStatusCode.OK).json({
      success: true,
      message: "EDUCATE API is running",
      data: null,
    });
  });

  // ============================================
  // AUTHENTICATION ROUTES
  // ============================================

  router.use(
    "/auth",
    createAuthRoutes({
      ...dependencies.auth,
      authenticateUser: dependencies.authenticateUser,
    }),
  );

  // ============================================
  // USER ROUTES
  // ============================================

  router.use("/users", createUserRoutes(dependencies));

  // ============================================
  // STORAGE ROUTES
  // ============================================

  router.use("/storage", createStorageRoutes(dependencies));

  // ============================================
  // COURSE ROUTES
  // ============================================

  router.use("/courses", createCourseRoutes(dependencies));

  // ============================================
  // CHAPTER ROUTES
  // ============================================

  router.use("/courses", createChapterRoutes(dependencies));

  // ============================================
  // CATEGORY ROUTES
  // ============================================

  router.use("/categories", createCategoryRoutes(dependencies));

  // ============================================
  // LESSON ROUTES
  // ============================================

  router.use("/courses", createLessonRoutes(dependencies));

  // ============================================
  // TEACHER APPLICATION ROUTES
  // ============================================

  router.use("/teacher-applications", createTeacherApplicationRoutes(dependencies));

  // ============================================
  // ASSIGNMENT ROUTES
  // ============================================

  router.use("/", createAssignmentRoutes(dependencies));

  // ============================================
  // ENROLLMENT ROUTES
  // ============================================

  router.use("/enrollments", createEnrollmentRoutes(dependencies));

  // ============================================
  // PAYMENT ROUTES
  // ============================================

  router.use("/payments", createPaymentRoutes(dependencies));

  // ============================================
  // ADMIN USER ROUTES
  // ============================================

  router.use("/admin/users", createAdminUserRoutes(dependencies));

  // ============================================
  // COURSE PROGRESS ROUTES
  // ============================================

  router.use("/course-progress", createCourseProgressRoutes(dependencies));

  // ============================================
  // WRITTEN ASSIGNMENT ROUTES
  // ============================================

  router.use("/", createWrittenAssignmentRoutes(dependencies));

  // ============================================
  // REVIEW ROUTES
  // ============================================

  router.use("/", createReviewRoutes(dependencies));

  // ============================================
  // WISHLIST ROUTES
  // ============================================

  router.use("/wishlist", createWishlistRoutes(dependencies));

  // ============================================
  // ADMIN COUPON ROUTES
  // ============================================

  router.use("/admin/coupons", createAdminCouponRoutes(dependencies));

  // ============================================
  // COUPON ROUTES
  // ============================================

  router.use("/coupons", createCouponRoutes(dependencies));

  // ============================================
  // STUDENT WALLET ROUTES
  // ============================================

  router.use("/student-wallet", createStudentWalletRoutes(dependencies));

  // ============================================
  // TEACHER FINANCE ROUTES
  // ============================================

  router.use("/teacher/finance", createTeacherFinanceRoutes(dependencies));

  // ============================================
  // ADMIN FINANCE ROUTES
  // ============================================

  router.use("/admin/finance", createAdminFinanceRoutes(dependencies));

  // ============================================
  // TEACHER LIVE SESSION ROUTES
  // ============================================

  router.use("/teacher/live-sessions", createTeacherLiveSessionRoutes(dependencies));

  // ============================================
  // ADMIN LIVE SESSION SETTLEMENT ROUTES
  // ============================================

  router.use("/admin/live-sessions", createAdminLiveSessionSettlementRoutes(dependencies));

  // ============================================
  // LIVE SESSION BOOKING ROUTES
  // ============================================

  // Register specific booking routes before
  // the dynamic public /:liveSessionId route.

  router.use("/live-sessions", createLiveSessionBookingRoutes(dependencies));

  // ============================================
  // PUBLIC LIVE SESSION ROUTES
  // ============================================

  router.use("/live-sessions", createPublicLiveSessionRoutes(dependencies));

  // ============================================
  // REFUND ROUTES
  // ============================================

  router.use("/refunds", createRefundRoutes(dependencies));

  // ============================================
  // CERTIFICATE ROUTES
  // ============================================

  router.use(
    "/certificates",

    createCertificateRoutes(dependencies),
  );

  // ============================================
  // SUBSCRIPTION ROUTES
  // ============================================

  router.use(
    "/subscriptions",

    createSubscriptionRoutes(dependencies),
  );

  return router;
};
