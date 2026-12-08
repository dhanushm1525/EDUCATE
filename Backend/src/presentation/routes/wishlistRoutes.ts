import { Router } from "express";

import { roleMiddleware } from "../middlewares/roleMiddleware";
import { validate } from "../middlewares/validationMiddleware";

import { UserRole } from "../../shared/enums/UserRole";

import type { RouteDependencies } from "./routeDependencies";

import {
    wishlistRequestSchema,
} from "../../shared/schema/wishlist/wishlistSchema";

export const createWishlistRoutes = (
    dependencies: Pick<
        RouteDependencies,
        "authenticateUser" | "wishlist"
    >,
) => {
    const router = Router();

    const learnerRoles = [
        UserRole.STUDENT,
        UserRole.TEACHER,
    ];

    // ============================================
    // GET MY WISHLIST
    // ============================================

    router.get(
        "/",
        dependencies.authenticateUser,
        roleMiddleware(learnerRoles),
        dependencies.wishlist.getMine.handle.bind(
            dependencies.wishlist.getMine,
        ),
    );

    // ============================================
    // ADD TO WISHLIST
    // ============================================

    router.post(
        "/:courseId",
        dependencies.authenticateUser,
        roleMiddleware(learnerRoles),
        validate(wishlistRequestSchema),
        dependencies.wishlist.add.handle.bind(
            dependencies.wishlist.add,
        ),
    );

    // ============================================
    // GET WISHLIST STATUS
    // ============================================

    router.get(
        "/:courseId/status",
        dependencies.authenticateUser,
        roleMiddleware(learnerRoles),
        validate(wishlistRequestSchema),
        dependencies.wishlist.getStatus.handle.bind(
            dependencies.wishlist.getStatus,
        ),
    );

    // ============================================
    // REMOVE FROM WISHLIST
    // ============================================

    router.delete(
        "/:courseId",
        dependencies.authenticateUser,
        roleMiddleware(learnerRoles),
        validate(wishlistRequestSchema),
        dependencies.wishlist.remove.handle.bind(
            dependencies.wishlist.remove,
        ),
    );

    return router;
};