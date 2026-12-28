import {
  Router,
  RequestHandler,
} from "express";

import { UserRole } from "../../shared/enums/UserRole";

import { roleMiddleware } from "../middlewares/roleMiddleware";

import type { RouteController } from "./routeDependencies";

interface CertificateRouteDependencies {
  authenticateUser: RequestHandler;

  certificates: {
    getMine: RouteController;

    verify: RouteController;

    download: RouteController;

    revoke: RouteController;
  };
}

export const createCertificateRoutes = (
  dependencies: CertificateRouteDependencies,
) => {
  const router = Router();

  const learnerRoles = [
    UserRole.STUDENT,

    UserRole.TEACHER,
  ];

  // ============================================
  // GET MY CERTIFICATES
  // ============================================

  router.get(
    "/me",

    dependencies.authenticateUser,

    roleMiddleware(learnerRoles),

    dependencies.certificates.getMine.handle.bind(
      dependencies.certificates.getMine,
    ),
  );

  // ============================================
  // PUBLIC CERTIFICATE VERIFICATION
  // ============================================

  router.get(
    "/verify/:verificationId",

    dependencies.certificates.verify.handle.bind(
      dependencies.certificates.verify,
    ),
  );

  // ============================================
  // DOWNLOAD CERTIFICATE PDF
  // ============================================

  router.get(
    "/:verificationId/download",

    dependencies.authenticateUser,

    roleMiddleware(learnerRoles),

    dependencies.certificates.download.handle.bind(
      dependencies.certificates.download,
    ),
  );

  // ============================================
  // ADMIN: REVOKE CERTIFICATE
  // ============================================

  router.patch(
    "/:verificationId/revoke",

    dependencies.authenticateUser,

    roleMiddleware(UserRole.ADMIN),

    dependencies.certificates.revoke.handle.bind(
      dependencies.certificates.revoke,
    ),
  );

  return router;
};