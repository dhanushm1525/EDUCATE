import { Router } from "express";

import type { RouteDependencies } from "./routeDependencies";
import { roleMiddleware } from "../middlewares/roleMiddleware";
import { validate } from "../middlewares/validationMiddleware";
import { UserRole } from "../../shared/enums/UserRole";
import {
  createLiveSessionSchema,
  updateLiveSessionSchema,
  publishLiveSessionSchema,
  getTeacherLiveSessionsSchema,
  getTeacherLiveSessionDetailsSchema,
  cancelLiveSessionSchema,
  startLiveSessionSchema,
  endLiveSessionSchema,
  getTeacherLiveSessionAttendanceSchema,
  requestLiveSessionEarningsReleaseSchema,
} from "../../shared/schema/liveSession/liveSessionSchema";

export const createTeacherLiveSessionRoutes = (
  dependencies: Pick<RouteDependencies, "authenticateUser" | "teacherLiveSessions">,
) => {
  const router = Router();
  const { authenticateUser, teacherLiveSessions } = dependencies;

  // ============================================
  // AUTHENTICATION AND AUTHORIZATION
  // ============================================

  router.use(authenticateUser, roleMiddleware(UserRole.TEACHER));

  // ============================================
  // CREATE LIVE SESSION
  // ============================================

  router.post(
    "/",
    validate(createLiveSessionSchema),
    teacherLiveSessions.create.handle.bind(teacherLiveSessions.create),
  );

  // ============================================
  // GET TEACHER LIVE SESSIONS
  // ============================================

  router.get(
    "/",
    validate(getTeacherLiveSessionsSchema),
    teacherLiveSessions.getMine.handle.bind(teacherLiveSessions.getMine),
  );

  // ============================================
  // GET LIVE SESSION DETAILS
  // ============================================

  router.get(
    "/:liveSessionId",
    validate(getTeacherLiveSessionDetailsSchema),
    teacherLiveSessions.getById.handle.bind(teacherLiveSessions.getById),
  );

  // ============================================
  // UPDATE LIVE SESSION
  // ============================================

  router.patch(
    "/:liveSessionId",
    validate(updateLiveSessionSchema),
    teacherLiveSessions.update.handle.bind(teacherLiveSessions.update),
  );

  // ============================================
  // PUBLISH LIVE SESSION
  // ============================================

  router.patch(
    "/:liveSessionId/publish",
    validate(publishLiveSessionSchema),
    teacherLiveSessions.publish.handle.bind(teacherLiveSessions.publish),
  );

  // ============================================
  // CANCEL LIVE SESSION
  // ============================================

  router.patch(
    "/:liveSessionId/cancel",
    validate(cancelLiveSessionSchema),
    teacherLiveSessions.cancel.handle.bind(teacherLiveSessions.cancel),
  );

  // ============================================
  // START LIVE SESSION
  // ============================================

  router.patch(
    "/:liveSessionId/start",
    validate(startLiveSessionSchema),
    teacherLiveSessions.start.handle.bind(teacherLiveSessions.start),
  );

  // ============================================
  // END LIVE SESSION
  // ============================================

  router.patch(
    "/:liveSessionId/end",
    validate(endLiveSessionSchema),
    teacherLiveSessions.end.handle.bind(teacherLiveSessions.end),
  );

  // ============================================
  // GET TEACHER LIVE SESSION ATTENDANCE
  // ============================================

  router.get(
    "/:liveSessionId/attendance",
    validate(getTeacherLiveSessionAttendanceSchema),
    teacherLiveSessions.getAttendance.handle.bind(teacherLiveSessions.getAttendance),
  );

  // ============================================
  // REQUEST LIVE SESSION EARNINGS RELEASE
  // ============================================

  router.post(
    "/:liveSessionId/earnings-release-request",
    validate(requestLiveSessionEarningsReleaseSchema),
    teacherLiveSessions.requestEarningsRelease.handle.bind(
      teacherLiveSessions.requestEarningsRelease,
    ),
  );

  return router;
};
