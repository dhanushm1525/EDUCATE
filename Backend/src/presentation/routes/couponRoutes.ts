import { Router } from "express";

import type { RouteDependencies } from "./routeDependencies";

import { roleMiddleware } from "../middlewares/roleMiddleware";
import { validate } from "../middlewares/validationMiddleware";

import { UserRole } from "../../shared/enums/UserRole";

import {
    validateCouponSchema,
    getAvailableCouponsSchema,
} from "../../shared/schema/coupon/couponSchema";

export const createCouponRoutes = (
    dependencies: Pick<
        RouteDependencies,
        "authenticateUser" | "coupons"
    >,
) => {
    const router = Router();

    const { authenticateUser, coupons } = dependencies;

    router.get(
        "/courses/:courseId/available",
        authenticateUser,
        roleMiddleware([
            UserRole.STUDENT,
            UserRole.TEACHER,
        ]),
        validate(getAvailableCouponsSchema),
        coupons.getAvailable.handle.bind(
            coupons.getAvailable,
        ),
    );

    router.post(
        "/validate",
        authenticateUser,
        roleMiddleware([
            UserRole.STUDENT,
            UserRole.TEACHER,
        ]),
        validate(validateCouponSchema),
        coupons.validate.handle.bind(
            coupons.validate,
        ),
    );

    return router;
};