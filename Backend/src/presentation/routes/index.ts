import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

import { Router } from "express";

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

import type { RouteDependencies } from "./routeDependencies";

import { createCourseProgressRoutes } from "./courseProgressRoutes";
import { createWrittenAssignmentRoutes } from "./writtenAssignmentRoutes";
import { createPaymentRoutes } from "./paymentRoutes";
import { createReviewRoutes } from "./reviewRoutes";
import { createWishlistRoutes } from "./wishlistRoutes";
import { createAdminCouponRoutes } from "./adminCouponRoutes";
import { createCouponRoutes } from "./couponRoutes";

import { createTeacherFinanceRoutes } from "./teacherFinanceRoutes";
import { createAdminFinanceRoutes } from "./adminFinanceRoutes";

import { createTeacherLiveSessionRoutes } from "./teacherLiveSessionRoutes";
import { createPublicLiveSessionRoutes } from "./publicLiveSessionRoutes";
import { createLiveSessionBookingRoutes } from "./liveSessionBookingRoutes";

import { createAdminLiveSessionSettlementRoutes } from "./adminLiveSessionSettlementRoutes";

import { createRefundRoutes } from "./refundRoutes";

// ============================================
// API ROUTER
// ============================================

export const createApiRouter = (
  dependencies: RouteDependencies,
) => {
  const router = Router();

  router.get("/health", (_req, res) => {
    return res.status(HttpStatusCode.OK).json({
      success: true,

      message: "EDUCATE API is running",

      data: null,
    });
  });

  router.use(
    "/auth",

    createAuthRoutes({
      ...dependencies.auth,

      authenticateUser: dependencies.authenticateUser,
    }),
  );

  router.use(
    "/users",
    createUserRoutes(dependencies),
  );

  router.use(
    "/storage",
    createStorageRoutes(dependencies),
  );

  router.use(
    "/courses",
    createCourseRoutes(dependencies),
  );

  router.use(
    "/courses",
    createChapterRoutes(dependencies),
  );

  router.use(
    "/categories",
    createCategoryRoutes(dependencies),
  );

  router.use(
    "/courses",
    createLessonRoutes(dependencies),
  );

  router.use(
    "/teacher-applications",
    createTeacherApplicationRoutes(dependencies),
  );

  router.use(
    "/",
    createAssignmentRoutes(dependencies),
  );

  router.use(
    "/enrollments",
    createEnrollmentRoutes(dependencies),
  );

  router.use(
    "/payments",
    createPaymentRoutes(dependencies),
  );

  router.use(
    "/admin/users",
    createAdminUserRoutes(dependencies),
  );

  router.use(
    "/course-progress",
    createCourseProgressRoutes(dependencies),
  );

  router.use(
    "/",
    createWrittenAssignmentRoutes(dependencies),
  );

  router.use(
    "/",
    createReviewRoutes(dependencies),
  );

  router.use(
    "/wishlist",
    createWishlistRoutes(dependencies),
  );

  router.use(
    "/admin/coupons",
    createAdminCouponRoutes(dependencies),
  );

  router.use(
    "/coupons",
    createCouponRoutes(dependencies),
  );

  router.use(
    "/teacher/finance",
    createTeacherFinanceRoutes(dependencies),
  );

  router.use(
    "/admin/finance",
    createAdminFinanceRoutes(dependencies),
  );

  // ============================================
  // TEACHER LIVE SESSION ROUTES
  // ============================================

  router.use(
    "/teacher/live-sessions",

    createTeacherLiveSessionRoutes(dependencies),
  );

  // ============================================
  // ADMIN LIVE SESSION SETTLEMENT ROUTES
  // ============================================

  router.use(
    "/admin/live-sessions",

    createAdminLiveSessionSettlementRoutes(
      dependencies,
    ),
  );

  // ============================================
  // LIVE SESSION BOOKING ROUTES
  // ============================================

  // Register specific booking routes before
  // the dynamic public /:liveSessionId route.

  router.use(
    "/live-sessions",

    createLiveSessionBookingRoutes(dependencies),
  );

  // ============================================
  // PUBLIC LIVE SESSION ROUTES
  // ============================================

  router.use(
    "/live-sessions",

    createPublicLiveSessionRoutes(dependencies),
  );

  // ============================================
  // REFUND ROUTES
  // ============================================

  router.use(
    "/refunds",

    createRefundRoutes(dependencies),
  );

  return router;
};