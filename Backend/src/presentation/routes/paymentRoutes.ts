import { Router } from "express";

import { UserRole } from "../../shared/enums/UserRole";

import { roleMiddleware } from "../middlewares/roleMiddleware";

import { validate } from "../middlewares/validationMiddleware";

import {
    createPaymentOrderSchema,
    verifyPaymentSchema,
} from "../../shared/schema/payment/paymentSchema";

import type { RouteDependencies } from "./routeDependencies";

export const createPaymentRoutes = (
    dependencies: Pick<
        RouteDependencies,
        "authenticateUser" | "payments"
    >,
) => {

    const router = Router();

    const learnerRoles = [
        UserRole.STUDENT,
        UserRole.TEACHER,
    ];

    // ============================================
    // RAZORPAY WEBHOOK
    // ============================================

    router.post(
        "/webhook",

        dependencies.payments.webhook.handle.bind(
            dependencies.payments.webhook,
        ),
    );

    // ============================================
    // CREATE PAYMENT ORDER
    // ============================================

    router.post(
        "/courses/:courseId/order",

        dependencies.authenticateUser,

        roleMiddleware(learnerRoles),

        validate(createPaymentOrderSchema),

        dependencies.payments.createOrder.handle.bind(
            dependencies.payments.createOrder,
        ),
    );

    // ============================================
    // VERIFY PAYMENT
    // ============================================

    router.post(
        "/verify",

        dependencies.authenticateUser,

        roleMiddleware(learnerRoles),

        validate(verifyPaymentSchema),

        dependencies.payments.verify.handle.bind(
            dependencies.payments.verify,
        ),
    );

    return router;
};