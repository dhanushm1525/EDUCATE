import { env } from "../config/env";

import { paymentGateway } from "./paymentDependencies";

// ============================================
// REPOSITORIES
// ============================================

import { MongoStudentWalletRepository } from "../repositories/MongoStudentWalletRepository";

import { MongoStudentWalletTransactionRepository } from "../repositories/MongoStudentWalletTransactionRepository";

import { MongoStudentWalletRechargeRepository } from "../repositories/MongoStudentWalletRechargeRepository";

// ============================================
// TRANSACTION SERVICES
// ============================================

import { MongoStudentWalletMutationTransaction } from "../services/MongoStudentWalletMutationTransaction";

import { MongoStudentWalletRechargeCreditTransaction } from "../services/MongoStudentWalletRechargeCreditTransaction";

// ============================================
// USE CASES
// ============================================

import { GetStudentWalletUseCase } from "../../application/use-cases/studentWallet/GetStudentWalletUseCase";

import { GetStudentWalletTransactionsUseCase } from "../../application/use-cases/studentWallet/GetStudentWalletTransactionsUseCase";

import { CreateStudentWalletRechargeOrderUseCase } from "../../application/use-cases/studentWallet/CreateStudentWalletRechargeOrderUseCase";

import { VerifyStudentWalletRechargeUseCase } from "../../application/use-cases/studentWallet/VerifyStudentWalletRechargeUseCase";

// ============================================
// CONTROLLERS
// ============================================

import { GetStudentWalletController } from "../../presentation/controllers/studentWallet/GetStudentWalletController";

import { GetStudentWalletTransactionsController } from "../../presentation/controllers/studentWallet/GetStudentWalletTransactionsController";

import { CreateStudentWalletRechargeOrderController } from "../../presentation/controllers/studentWallet/CreateStudentWalletRechargeOrderController";

import { VerifyStudentWalletRechargeController } from "../../presentation/controllers/studentWallet/VerifyStudentWalletRechargeController";

// ============================================
// INITIALIZE REPOSITORIES
// ============================================

export const studentWalletRepository =
    new MongoStudentWalletRepository();

export const studentWalletTransactionRepository =
    new MongoStudentWalletTransactionRepository();

export const studentWalletRechargeRepository =
    new MongoStudentWalletRechargeRepository();

// ============================================
// INITIALIZE WALLET MUTATION TRANSACTION
// ============================================

export const studentWalletMutationTransaction =
    new MongoStudentWalletMutationTransaction();

// ============================================
// INITIALIZE RECHARGE CREDIT TRANSACTION
// ============================================

export const studentWalletRechargeCreditTransaction =
    new MongoStudentWalletRechargeCreditTransaction(
        studentWalletMutationTransaction,
    );

// ============================================
// GET STUDENT WALLET USE CASE
// ============================================

export const getStudentWalletUseCase =
    new GetStudentWalletUseCase(
        studentWalletRepository,
    );

// ============================================
// GET WALLET TRANSACTIONS USE CASE
// ============================================

export const getStudentWalletTransactionsUseCase =
    new GetStudentWalletTransactionsUseCase(
        studentWalletTransactionRepository,
    );

// ============================================
// CREATE RECHARGE ORDER USE CASE
// ============================================

export const createStudentWalletRechargeOrderUseCase =
    new CreateStudentWalletRechargeOrderUseCase(
        studentWalletRechargeRepository,

        paymentGateway,

        env.razorpayKeyId,
    );

// ============================================
// VERIFY RECHARGE PAYMENT USE CASE
// ============================================

export const verifyStudentWalletRechargeUseCase =
    new VerifyStudentWalletRechargeUseCase(
        studentWalletRechargeRepository,

        paymentGateway,

        studentWalletRechargeCreditTransaction,
    );

// ============================================
// GET STUDENT WALLET CONTROLLER
// ============================================

export const getStudentWalletController =
    new GetStudentWalletController(
        getStudentWalletUseCase,
    );

// ============================================
// GET WALLET TRANSACTIONS CONTROLLER
// ============================================

export const getStudentWalletTransactionsController =
    new GetStudentWalletTransactionsController(
        getStudentWalletTransactionsUseCase,
    );

// ============================================
// CREATE RECHARGE ORDER CONTROLLER
// ============================================

export const createStudentWalletRechargeOrderController =
    new CreateStudentWalletRechargeOrderController(
        createStudentWalletRechargeOrderUseCase,
    );

// ============================================
// VERIFY RECHARGE PAYMENT CONTROLLER
// ============================================

export const verifyStudentWalletRechargeController =
    new VerifyStudentWalletRechargeController(
        verifyStudentWalletRechargeUseCase,
    );

// ============================================
// EXPORT CONTROLLER GROUP
// ============================================

export const studentWalletControllers = {
    getWallet:
        getStudentWalletController,

    getTransactions:
        getStudentWalletTransactionsController,

    createRechargeOrder:
        createStudentWalletRechargeOrderController,

    verifyRecharge:
        verifyStudentWalletRechargeController,
};