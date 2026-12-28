// ============================================
// INFRASTRUCTURE TRANSACTION SERVICES
// ============================================

import { MongoWalletCouponRedemptionTransaction } from "../services/MongoWalletCouponRedemptionTransaction";

import { MongoWalletCourseEnrollmentTransaction } from "../services/MongoWalletCourseEnrollmentTransaction";

// ============================================
// APPLICATION USE CASE
// ============================================

import { PurchaseCourseWithWalletUseCase } from "../../application/use-cases/payment/PurchaseCourseWithWalletUseCase";

// ============================================
// PRESENTATION CONTROLLER
// ============================================

import { PurchaseCourseWithWalletController } from "../../presentation/controllers/payment/PurchaseCourseWithWalletController";

// ============================================
// SHARED DEPENDENCIES
// ============================================

import { unifiedWalletPurchaseTransaction } from "./walletPurchaseDependencies";

import {
    teacherEarningTransaction,
    abandonCoursePaymentUseCase,
} from "./paymentDependencies";

import { paymentRepository } from "./repositoryDependencies";

// ============================================
// WALLET COUPON REDEMPTION TRANSACTION
// ============================================

export const walletCouponRedemptionTransaction =
    new MongoWalletCouponRedemptionTransaction();

// ============================================
// WALLET COURSE ENROLLMENT TRANSACTION
// ============================================

export const walletCourseEnrollmentTransaction =
    new MongoWalletCourseEnrollmentTransaction(
        unifiedWalletPurchaseTransaction,

        walletCouponRedemptionTransaction,

        teacherEarningTransaction,
    );

// ============================================
// PURCHASE COURSE WITH WALLET USE CASE
// ============================================

export const purchaseCourseWithWalletUseCase =
    new PurchaseCourseWithWalletUseCase(
        walletCourseEnrollmentTransaction,

        paymentRepository,

        abandonCoursePaymentUseCase,
    );

// ============================================
// PURCHASE COURSE WITH WALLET CONTROLLER
// ============================================

export const purchaseCourseWithWalletController =
    new PurchaseCourseWithWalletController(
        purchaseCourseWithWalletUseCase,
    );