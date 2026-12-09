import { Router } from "express";

import type { RouteDependencies } from "./routeDependencies";

import { roleMiddleware } from "../middlewares/roleMiddleware";
import { validate } from "../middlewares/validationMiddleware";

import { UserRole } from "../../shared/enums/UserRole";

import {
    createCouponSchema,
    getCouponsSchema,
    getCouponDetailsSchema,
    updateCouponSchema,
    updateCouponStatusSchema,
    getCouponRedemptionsSchema,
} from "../../shared/schema/coupon/couponSchema";

export const createAdminCouponRoutes = (
    dependencies: Pick<
        RouteDependencies,
        "authenticateUser" | "coupons"
    >,
) => {
    const router = Router();

    const { authenticateUser, coupons } = dependencies;

    router.use(
        authenticateUser,
        roleMiddleware(UserRole.ADMIN),
    );

    router.post(
        "/",
        validate(createCouponSchema),
        coupons.create.handle.bind(coupons.create),
    );

    router.get(
        "/",
        validate(getCouponsSchema),
        coupons.getAll.handle.bind(coupons.getAll),
    );

    router.get(
        "/:couponId",
        validate(getCouponDetailsSchema),
        coupons.getById.handle.bind(coupons.getById),
    );

    router.patch(
        "/:couponId",
        validate(updateCouponSchema),
        coupons.update.handle.bind(coupons.update),
    );

    router.patch(
        "/:couponId/status",
        validate(updateCouponStatusSchema),
        coupons.updateStatus.handle.bind(
            coupons.updateStatus,
        ),
    );

    router.get(
        "/:couponId/redemptions",
        validate(getCouponRedemptionsSchema),
        coupons.getRedemptions.handle.bind(
            coupons.getRedemptions,
        ),
    );

    return router;
};