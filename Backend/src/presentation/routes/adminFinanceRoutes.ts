import { Router } from "express";

import type { RouteDependencies } from "./routeDependencies";

import { roleMiddleware } from "../middlewares/roleMiddleware";

import { UserRole } from "../../shared/enums/UserRole";

export const createAdminFinanceRoutes = (

    dependencies: Pick<
        RouteDependencies,
        "authenticateUser" | "adminFinance"
    >,

) => {

    const router = Router();

    const {
        authenticateUser,
        adminFinance,
    } = dependencies;

    // ============================================
    // AUTHENTICATION AND AUTHORIZATION
    // ============================================

    router.use(
        authenticateUser,
        roleMiddleware(UserRole.ADMIN),
    );

    // ============================================
    // PLATFORM REVENUE SUMMARY
    // ============================================

    router.get(
        "/summary",

        adminFinance.getSummary.handle.bind(
            adminFinance.getSummary,
        ),
    );

    // ============================================
    // TEACHER EARNINGS
    // ============================================

    router.get(
        "/earnings",

        adminFinance.getEarnings.handle.bind(
            adminFinance.getEarnings,
        ),
    );

    // ============================================
    // PAYOUT REQUESTS
    // ============================================

    router.get(
        "/payouts",

        adminFinance.getPayouts.handle.bind(
            adminFinance.getPayouts,
        ),
    );

    // ============================================
    // APPROVE PAYOUT
    // ============================================

    router.patch(
        "/payouts/:payoutId/approve",

        adminFinance.approvePayout.handle.bind(
            adminFinance.approvePayout,
        ),
    );

    // ============================================
    // REJECT PAYOUT
    // ============================================

    router.patch(
        "/payouts/:payoutId/reject",

        adminFinance.rejectPayout.handle.bind(
            adminFinance.rejectPayout,
        ),
    );

    // ============================================
    // SETTLE PAYOUT
    // ============================================

    router.patch(
        "/payouts/:payoutId/settle",

        adminFinance.settlePayout.handle.bind(
            adminFinance.settlePayout,
        ),
    );

    return router;
};