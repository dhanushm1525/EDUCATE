import { Router, RequestHandler } from "express";

import { UserRole } from "../../shared/enums/UserRole";

import { roleMiddleware } from "../middlewares/roleMiddleware";

import type { RouteController } from "./routeDependencies";

// ============================================
// SUBSCRIPTION ROUTE DEPENDENCIES
// ============================================

interface SubscriptionRouteDependencies {
    authenticateUser: RequestHandler;

    subscriptions: {
        getPlans: RouteController;

        getAllPlans: RouteController;

        savePlan: RouteController;

        getMine: RouteController;

        createOrder: RouteController;

        verifyPayment: RouteController;

        purchaseWithWallet: RouteController;

        getAllSubscriptions: RouteController;

        getPayments: RouteController;

        refreshPayment: RouteController;

        cancelPayment: RouteController;
    };
}

// ============================================
// ELIGIBLE LEARNER ROLES
// ============================================

const LEARNER_ROLES = [
    UserRole.STUDENT,

    UserRole.TEACHER,
];

// ============================================
// SUBSCRIPTION ROUTES
// ============================================

export const createSubscriptionRoutes = (
    dependencies: SubscriptionRouteDependencies,
) => {
    const router = Router();

    const {
        authenticateUser,

        subscriptions,
    } = dependencies;

    // ============================================
    // GET AVAILABLE PLANS
    // ============================================

    router.get(
        "/plans",

        authenticateUser,

        roleMiddleware(LEARNER_ROLES),

        subscriptions.getPlans.handle.bind(
            subscriptions.getPlans,
        ),
    );

    // ============================================
    // GET MY SUBSCRIPTION
    // ============================================

    router.get(
        "/me",

        authenticateUser,

        roleMiddleware(LEARNER_ROLES),

        subscriptions.getMine.handle.bind(
            subscriptions.getMine,
        ),
    );

    // ============================================
    // CREATE RAZORPAY ORDER
    // ============================================

    router.post(
        "/create-order",

        authenticateUser,

        roleMiddleware(LEARNER_ROLES),

        subscriptions.createOrder.handle.bind(
            subscriptions.createOrder,
        ),
    );

    // ============================================
    // VERIFY RAZORPAY PAYMENT
    // ============================================

    router.post(
        "/verify-payment",

        authenticateUser,

        roleMiddleware(LEARNER_ROLES),

        subscriptions.verifyPayment.handle.bind(
            subscriptions.verifyPayment,
        ),
    );

    // ============================================
    // PURCHASE SUBSCRIPTION WITH WALLET
    // ============================================

    router.post(
        "/purchase-with-wallet",

        authenticateUser,

        roleMiddleware(LEARNER_ROLES),

        subscriptions.purchaseWithWallet.handle.bind(
            subscriptions.purchaseWithWallet,
        ),
    );

    // ============================================
    // GET SUBSCRIPTION PAYMENT HISTORY
    // ============================================

    router.get(
        "/payments",

        authenticateUser,

        roleMiddleware(LEARNER_ROLES),

        subscriptions.getPayments.handle.bind(
            subscriptions.getPayments,
        ),
    );

    // ============================================
    // REFRESH SUBSCRIPTION PAYMENT
    // ============================================

    router.post(
        "/payments/:paymentId/refresh",

        authenticateUser,

        roleMiddleware(LEARNER_ROLES),

        subscriptions.refreshPayment.handle.bind(
            subscriptions.refreshPayment,
        ),
    );

    // ============================================
    // CANCEL SUBSCRIPTION CHECKOUT
    // ============================================

    router.post(
        "/payments/:paymentId/cancel",

        authenticateUser,

        roleMiddleware(LEARNER_ROLES),

        subscriptions.cancelPayment.handle.bind(
            subscriptions.cancelPayment,
        ),
    );

    // ============================================
    // ADMIN: GET ALL PLANS
    // ============================================

    router.get(
        "/admin/plans",

        authenticateUser,

        roleMiddleware(UserRole.ADMIN),

        subscriptions.getAllPlans.handle.bind(
            subscriptions.getAllPlans,
        ),
    );

    // ============================================
    // ADMIN: SAVE SUBSCRIPTION PLAN
    // ============================================

    router.put(
        "/admin/plans/:billingPeriod",

        authenticateUser,

        roleMiddleware(UserRole.ADMIN),

        subscriptions.savePlan.handle.bind(
            subscriptions.savePlan,
        ),
    );

    // ============================================
    // ADMIN: GET ALL SUBSCRIBERS
    // ============================================

    router.get(
        "/admin",

        authenticateUser,

        roleMiddleware(UserRole.ADMIN),

        subscriptions.getAllSubscriptions.handle.bind(
            subscriptions.getAllSubscriptions,
        ),
    );

    return router;
};