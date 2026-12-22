import { Router } from "express";

import type { RouteDependencies } from "./routeDependencies";

import { roleMiddleware } from "../middlewares/roleMiddleware";

import { validate } from "../middlewares/validationMiddleware";

import { UserRole } from "../../shared/enums/UserRole";

import {
  getAdminLiveSessionSettlementReviewsSchema,

  getAdminLiveSessionSettlementReviewDetailsSchema,
} from "../../shared/schema/liveSession/adminLiveSessionSettlementReviewSchema";

// ============================================
// ADMIN LIVE SESSION SETTLEMENT ROUTES
// ============================================

export const createAdminLiveSessionSettlementRoutes = (
  dependencies: Pick<
    RouteDependencies,
    "authenticateUser" | "adminLiveSessionSettlements"
  >,
) => {
  const router = Router();

  const {
    authenticateUser,

    adminLiveSessionSettlements,
  } = dependencies;

  // ============================================
  // AUTHENTICATION AND AUTHORIZATION
  // ============================================

  router.use(
    authenticateUser,

    roleMiddleware(UserRole.ADMIN),
  );

  // ============================================
  // GET SETTLEMENT REVIEW QUEUE
  // ============================================

  router.get(
    "/settlement-reviews",

    validate(
      getAdminLiveSessionSettlementReviewsSchema,
    ),

    adminLiveSessionSettlements.getReviews.handle.bind(
      adminLiveSessionSettlements.getReviews,
    ),
  );

  // ============================================
  // GET SETTLEMENT REVIEW DETAILS
  // ============================================

  router.get(
    "/settlement-reviews/:liveSessionId",

    validate(
      getAdminLiveSessionSettlementReviewDetailsSchema,
    ),

    adminLiveSessionSettlements.getReviewDetails.handle.bind(
      adminLiveSessionSettlements.getReviewDetails,
    ),
  );

  return router;
};