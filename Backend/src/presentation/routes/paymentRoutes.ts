
import { Router } from "express";

import { UserRole } from "../../shared/enums/UserRole";
import { roleMiddleware } from "../middlewares/roleMiddleware";
import type { RouteDependencies } from "./routeDependencies";

export const createPaymentRoutes = (
    dependencies: Pick<RouteDependencies, "authenticateUser" | "payments">,
) => {
    const router = Router();

    // Razorpay webhook - public endpoint (no authentication required)
    router.post(
        "/webhook",
        dependencies.payments.webhook.handle.bind(
            dependencies.payments.webhook,
        ),
    );

    // Create payment order
    router.post(
        "/courses/:courseId/order",
        dependencies.authenticateUser,
        roleMiddleware([UserRole.STUDENT, UserRole.TEACHER]),
        dependencies.payments.createOrder.handle.bind(
            dependencies.payments.createOrder,
        ),
    );

    // Verify payment
    router.post(
        "/verify",
        dependencies.authenticateUser,
        roleMiddleware([UserRole.STUDENT, UserRole.TEACHER]),
        dependencies.payments.verify.handle.bind(
            dependencies.payments.verify,
        ),
    );

    return router;
};
