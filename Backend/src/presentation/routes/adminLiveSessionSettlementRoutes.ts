import { Router } from "express";

import type { RouteDependencies } from "./routeDependencies";

import { roleMiddleware } from "../middlewares/roleMiddleware";

import { validate } from "../middlewares/validationMiddleware";

import { UserRole } from "../../shared/enums/UserRole";

import {
  getAdminLiveSessionSettlementReviewsSchema,

  getAdminLiveSessionSettlementReviewDetailsSchema,

  approveAdminLiveSessionSettlementSchema,

  rejectAdminLiveSessionSettlementSchema,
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

  // ============================================
  // APPROVE LIVE SESSION SETTLEMENT
  // ============================================

  router.patch(
    "/settlement-reviews/:liveSessionId/approve",

    validate(
      approveAdminLiveSessionSettlementSchema,
    ),

    adminLiveSessionSettlements.approveSettlement.handle.bind(
      adminLiveSessionSettlements.approveSettlement,
    ),
  );

  // ============================================
  // REJECT LIVE SESSION SETTLEMENT
  // ============================================

  router.patch(
    "/settlement-reviews/:liveSessionId/reject",

    validate(
      rejectAdminLiveSessionSettlementSchema,
    ),

    adminLiveSessionSettlements.rejectSettlement.handle.bind(
      adminLiveSessionSettlements.rejectSettlement,
    ),
  );

  return router;
};