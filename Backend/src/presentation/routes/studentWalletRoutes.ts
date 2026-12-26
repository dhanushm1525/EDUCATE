import { Router } from "express";

import type { RouteDependencies } from "./routeDependencies";

import { roleMiddleware } from "../middlewares/roleMiddleware";

import { validate } from "../middlewares/validationMiddleware";

import { UserRole } from "../../shared/enums/UserRole";

import { getStudentWalletTransactionsSchema } from "../../shared/schema/studentWallet/studentWalletSchema";

import {
    createStudentWalletRechargeOrderSchema,
    verifyStudentWalletRechargeSchema,
} from "../../shared/schema/studentWallet/studentWalletRechargeSchema";

// ============================================
// STUDENT WALLET ROUTES
// ============================================

export const createStudentWalletRoutes = (
    dependencies: Pick<
        RouteDependencies,
        "authenticateUser" | "studentWallet"
    >,
) => {
    const router = Router();

    const {
        authenticateUser,

        studentWallet,
    } = dependencies;

    // ============================================
    // AUTHENTICATION AND AUTHORIZATION
    // ============================================

    router.use(
        authenticateUser,

        roleMiddleware([
            UserRole.STUDENT,

            UserRole.TEACHER,
        ]),
    );

    // ============================================
    // GET STUDENT WALLET
    // ============================================

    router.get(
        "/",

        studentWallet.getWallet.handle.bind(
            studentWallet.getWallet,
        ),
    );

    // ============================================
    // GET STUDENT WALLET TRANSACTIONS
    // ============================================

    router.get(
        "/transactions",

        validate(
            getStudentWalletTransactionsSchema,
        ),

        studentWallet.getTransactions.handle.bind(
            studentWallet.getTransactions,
        ),
    );

    // ============================================
    // CREATE WALLET RECHARGE ORDER
    // ============================================

    router.post(
        "/recharges/order",

        validate(
            createStudentWalletRechargeOrderSchema,
        ),

        studentWallet.createRechargeOrder.handle.bind(
            studentWallet.createRechargeOrder,
        ),
    );

    // ============================================
    // VERIFY WALLET RECHARGE PAYMENT
    // ============================================

    router.post(
        "/recharges/verify",

        validate(
            verifyStudentWalletRechargeSchema,
        ),

        studentWallet.verifyRecharge.handle.bind(
            studentWallet.verifyRecharge,
        ),
    );

    return router;
};