import { Router, RequestHandler } from "express";
import { UserRole } from "../../shared/enums/UserRole";
import { roleMiddleware } from "../middlewares/roleMiddleware";
import type { RouteController } from "./routeDependencies";

// ============================================
// CERTIFICATE ROUTE DEPENDENCIES
// ============================================

interface CertificateRouteDependencies {
  authenticateUser: RequestHandler;
  certificates: {
    getMine: RouteController;
    verify: RouteController;
    download: RouteController;
    revoke: RouteController;
    getAll: RouteController;
  };
}

const LEARNER_ROLES = [UserRole.STUDENT, UserRole.TEACHER];

// ============================================
// CERTIFICATE ROUTES
// ============================================

export const createCertificateRoutes = (
  dependencies: CertificateRouteDependencies,
) => {
  const router = Router();
  const { authenticateUser, certificates } = dependencies;

  router.get(
    "/me",
    authenticateUser,
    roleMiddleware(LEARNER_ROLES),
    certificates.getMine.handle.bind(certificates.getMine),
  );

  router.get(
    "/admin",
    authenticateUser,
    roleMiddleware(UserRole.ADMIN),
    certificates.getAll.handle.bind(certificates.getAll),
  );

  router.get(
    "/verify/:verificationId",
    certificates.verify.handle.bind(certificates.verify),
  );

  router.get(
    "/:verificationId/download",
    authenticateUser,
    roleMiddleware(LEARNER_ROLES),
    certificates.download.handle.bind(certificates.download),
  );

  router.patch(
    "/:verificationId/revoke",
    authenticateUser,
    roleMiddleware(UserRole.ADMIN),
    certificates.revoke.handle.bind(certificates.revoke),
  );

  return router;
};