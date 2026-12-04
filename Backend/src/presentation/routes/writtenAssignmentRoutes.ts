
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

    router.get(
        "/written-assignments/teacher",
        dependencies.authenticateUser,
        roleMiddleware(UserRole.TEACHER),
        dependencies.writtenAssignments.getTeacherAssignments.handle.bind(
            dependencies.writtenAssignments.getTeacherAssignments,
        ),
    );

    // ========================================
    // TEACHER REVIEW ROUTES
    // ========================================

    router.patch(
        "/written-assignments/submissions/:submissionId/review",
        dependencies.authenticateUser,
        roleMiddleware(UserRole.TEACHER),
        dependencies.writtenAssignments.reviewSubmission.handle.bind(
            dependencies.writtenAssignments.reviewSubmission,
        ),
    );

    router.get(
        "/written-assignments/:writtenAssignmentId/submissions",
        dependencies.authenticateUser,
        roleMiddleware(UserRole.TEACHER),
        dependencies.writtenAssignments.getTeacherSubmissions.handle.bind(
            dependencies.writtenAssignments.getTeacherSubmissions,
        ),
    );


    router.get(
        "/written-assignments/submissions/:submissionId/download-url",
        dependencies.authenticateUser,
        roleMiddleware(UserRole.TEACHER),
        dependencies.writtenAssignments.generateTeacherDownloadUrl.handle.bind(
            dependencies.writtenAssignments.generateTeacherDownloadUrl,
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


    router.post(
        "/written-assignments/:writtenAssignmentId/submissions",
        dependencies.authenticateUser,
        roleMiddleware([UserRole.STUDENT, UserRole.TEACHER]),
        dependencies.writtenAssignments.confirmSubmission.handle.bind(
            dependencies.writtenAssignments.confirmSubmission,
        ),
    );


    router.get(
        "/courses/:courseId/written-assignments",
        dependencies.authenticateUser,
        roleMiddleware([UserRole.STUDENT, UserRole.TEACHER]),
        dependencies.writtenAssignments.getStudentCourseAssignments.handle.bind(
            dependencies.writtenAssignments.getStudentCourseAssignments,
        ),
    );



    return router;
};
