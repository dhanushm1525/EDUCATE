import { Router } from "express";

import type { RouteDependencies } from "./routeDependencies";

import { roleMiddleware } from "../middlewares/roleMiddleware";
import { validate } from "../middlewares/validationMiddleware";

import { UserRole } from "../../shared/enums/UserRole";

import { validateCouponSchema } from "../../shared/schema/coupon/couponSchema";

export const createCouponRoutes = (
    dependencies: Pick<
        RouteDependencies,
        "authenticateUser" | "coupons"
    >,
) => {
    const router = Router();

    const { authenticateUser, coupons } = dependencies;

    router.post(
        "/validate",
        authenticateUser,
        roleMiddleware([
            UserRole.STUDENT,
            UserRole.TEACHER,
        ]),
        validate(validateCouponSchema),
        coupons.validate.handle.bind(coupons.validate),
    );

    return router;
};  