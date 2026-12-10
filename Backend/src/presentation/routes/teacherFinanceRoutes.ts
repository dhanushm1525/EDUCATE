import { Router } from "express";

import type { RouteDependencies } from "./routeDependencies";

import { roleMiddleware } from "../middlewares/roleMiddleware";

import { UserRole } from "../../shared/enums/UserRole";

export const createTeacherFinanceRoutes = (

    dependencies: Pick<
        RouteDependencies,
        "authenticateUser" | "teacherFinance"
    >,

) => {

    const router = Router();

    const {
        authenticateUser,
        teacherFinance,
    } = dependencies;

    // ============================================
    // AUTHENTICATION AND AUTHORIZATION
    // ============================================

    router.use(
        authenticateUser,
        roleMiddleware(UserRole.TEACHER),
    );

    // ============================================
    // FINANCIAL SUMMARY
    // ============================================

    router.get(
        "/summary",

        teacherFinance.getSummary.handle.bind(
            teacherFinance.getSummary,
        ),
    );

    // ============================================
    // EARNINGS
    // ============================================

    router.get(
        "/earnings",

        teacherFinance.getEarnings.handle.bind(
            teacherFinance.getEarnings,
        ),
    );

    // ============================================
    // WALLET
    // ============================================

    router.get(
        "/wallet",

        teacherFinance.getWallet.handle.bind(
            teacherFinance.getWallet,
        ),
    );

    router.get(
        "/wallet/transactions",

        teacherFinance.getWalletTransactions.handle.bind(
            teacherFinance.getWalletTransactions,
        ),
    );

    // ============================================
    // PAYOUT REQUESTS
    // ============================================

    router.get(
        "/payouts",

        teacherFinance.getPayouts.handle.bind(
            teacherFinance.getPayouts,
        ),
    );

    router.post(
        "/payouts",

        teacherFinance.createPayout.handle.bind(
            teacherFinance.createPayout,
        ),
    );

    return router;
};