import { Router } from "express";

import { roleMiddleware } from "../middlewares/roleMiddleware";
import { validate } from "../middlewares/validationMiddleware";

import { UserRole } from "../../shared/enums/UserRole";

import type { RouteDependencies } from "./routeDependencies";

import {
    createReviewRequestSchema,
    updateReviewRequestSchema,
    deleteReviewRequestSchema,
    getCourseReviewsRequestSchema,
    getMyCourseReviewRequestSchema,
    getAllReviewsRequestSchema,
} from "../../shared/schema/review/reviewSchema";

export const createReviewRoutes = (
    dependencies: Pick<
        RouteDependencies,
        "authenticateUser" | "reviews"
    >,
) => {
    const router = Router();

    const learnerRoles = [
        UserRole.STUDENT,
        UserRole.TEACHER,
    ];

    // ============================================
    // PUBLIC REVIEW ROUTES
    // ============================================

    router.get(
        "/courses/:courseId/reviews",
        validate(getCourseReviewsRequestSchema),
        dependencies.reviews.getByCourse.handle.bind(
            dependencies.reviews.getByCourse,
        ),
    );

    // ============================================
    // LEARNER REVIEW ROUTES
    // ============================================

    router.post(
        "/courses/:courseId/reviews",
        dependencies.authenticateUser,
        roleMiddleware(learnerRoles),
        validate(createReviewRequestSchema),
        dependencies.reviews.create.handle.bind(
            dependencies.reviews.create,
        ),
    );

    router.get(
        "/courses/:courseId/reviews/me",
        dependencies.authenticateUser,
        roleMiddleware(learnerRoles),
        validate(getMyCourseReviewRequestSchema),
        dependencies.reviews.getMine.handle.bind(
            dependencies.reviews.getMine,
        ),
    );

    router.patch(
        "/reviews/:reviewId",
        dependencies.authenticateUser,
        roleMiddleware(learnerRoles),
        validate(updateReviewRequestSchema),
        dependencies.reviews.update.handle.bind(
            dependencies.reviews.update,
        ),
    );

    router.delete(
        "/reviews/:reviewId",
        dependencies.authenticateUser,
        roleMiddleware(learnerRoles),
        validate(deleteReviewRequestSchema),
        dependencies.reviews.delete.handle.bind(
            dependencies.reviews.delete,
        ),
    );

    // ============================================
    // ADMIN REVIEW ROUTES
    // ============================================

    router.get(
        "/admin/reviews",
        dependencies.authenticateUser,
        roleMiddleware(UserRole.ADMIN),
        validate(getAllReviewsRequestSchema),
        dependencies.reviews.getAll.handle.bind(
            dependencies.reviews.getAll,
        ),
    );

    router.delete(
        "/admin/reviews/:reviewId",
        dependencies.authenticateUser,
        roleMiddleware(UserRole.ADMIN),
        validate(deleteReviewRequestSchema),
        dependencies.reviews.adminDelete.handle.bind(
            dependencies.reviews.adminDelete,
        ),
    );

    return router;
};