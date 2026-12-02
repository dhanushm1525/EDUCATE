
import { Router } from "express";

import { roleMiddleware } from "../middlewares/roleMiddleware";
import { UserRole } from "../../shared/enums/UserRole";
import type { RouteDependencies } from "./routeDependencies";

export const createWrittenAssignmentRoutes = (
    dependencies: Pick<RouteDependencies, "authenticateUser" | "writtenAssignments">,
) => {
    const router = Router();

    // ========================================
    // TEACHER WRITTEN ASSIGNMENT ROUTES
    // ========================================

    router.post(
        "/lessons/:lessonId/written-assignments",
        dependencies.authenticateUser,
        roleMiddleware(UserRole.TEACHER),
        dependencies.writtenAssignments.create.handle.bind(
            dependencies.writtenAssignments.create,
        ),
    );

    router.get(
        "/lessons/:lessonId/written-assignments",
        dependencies.authenticateUser,
        roleMiddleware(UserRole.TEACHER),
        dependencies.writtenAssignments.getByLesson.handle.bind(
            dependencies.writtenAssignments.getByLesson,
        ),
    );


    // ========================================
    // STUDENT AND ENROLLED TEACHER ROUTES
    // ========================================

    router.post(
        "/written-assignments/:writtenAssignmentId/upload-url",
        dependencies.authenticateUser,
        roleMiddleware([UserRole.STUDENT, UserRole.TEACHER]),
        dependencies.writtenAssignments.generateUploadUrl.handle.bind(
            dependencies.writtenAssignments.generateUploadUrl,
        ),
    );
    return router;
};
