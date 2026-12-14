import { Router } from "express";

import type { RouteDependencies } from "./routeDependencies";

import { roleMiddleware } from "../middlewares/roleMiddleware";

import { validate } from "../middlewares/validationMiddleware";

import { UserRole } from "../../shared/enums/UserRole";

import {
  getMyRefundsSchema,
  refreshLiveSessionRefundSchema,
} from "../../shared/schema/refund/refundSchema";

export const createRefundRoutes = (
  dependencies: Pick<RouteDependencies, "authenticateUser" | "refunds">,
) => {
  const router = Router();

  const { authenticateUser, refunds } = dependencies;

  // ============================================
  // MY REFUND HISTORY
  // ============================================

  router.get(
    "/my",

    authenticateUser,

    roleMiddleware([UserRole.STUDENT, UserRole.TEACHER]),

    validate(getMyRefundsSchema),

    refunds.getMine.handle.bind(refunds.getMine),
  );

  // ============================================
  // REFRESH LIVE SESSION REFUND
  // ============================================

  router.post(
    "/:refundId/refresh",

    authenticateUser,

    roleMiddleware([UserRole.STUDENT, UserRole.TEACHER, UserRole.ADMIN]),

    validate(refreshLiveSessionRefundSchema),

    refunds.refreshLiveSessionRefund.handle.bind(refunds.refreshLiveSessionRefund),
  );

  return router;
};
