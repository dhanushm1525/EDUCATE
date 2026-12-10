// ============================================
// REPOSITORIES
// ============================================

import {
    teacherEarningRepository,
    walletRepository,
    walletTransactionRepository,
    payoutRequestRepository,
} from "./repositoryDependencies";

// ============================================
// TEACHER FINANCE USE CASES
// ============================================

import { GetTeacherFinanceSummaryUseCase } from "../../application/use-cases/finance/GetTeacherFinanceSummaryUseCase";

import { GetTeacherEarningsUseCase } from "../../application/use-cases/finance/GetTeacherEarningsUseCase";

import { GetTeacherWalletUseCase } from "../../application/use-cases/finance/GetTeacherWalletUseCase";

import { GetTeacherWalletTransactionsUseCase } from "../../application/use-cases/finance/GetTeacherWalletTransactionsUseCase";

import { GetTeacherPayoutRequestsUseCase } from "../../application/use-cases/finance/GetTeacherPayoutRequestsUseCase";

// ============================================
// ADMIN FINANCE USE CASES
// ============================================

import { GetAdminFinanceSummaryUseCase } from "../../application/use-cases/finance/GetAdminFinanceSummaryUseCase";

import { GetAdminEarningsUseCase } from "../../application/use-cases/finance/GetAdminEarningsUseCase";

import { GetAdminPayoutRequestsUseCase } from "../../application/use-cases/finance/GetAdminPayoutRequestsUseCase";

// ============================================
// PAYOUT USE CASES
// ============================================

import { CreatePayoutRequestUseCase } from "../../application/use-cases/finance/CreatePayoutRequestUseCase";

import { ApprovePayoutUseCase } from "../../application/use-cases/finance/ApprovePayoutUseCase";

import { RejectPayoutUseCase } from "../../application/use-cases/finance/RejectPayoutUseCase";

import { SettlePayoutUseCase } from "../../application/use-cases/finance/SettlePayoutUseCase";

// ============================================
// PAYOUT TRANSACTION SERVICES
// ============================================

import { MongoPayoutWalletService } from "../services/MongoPayoutWalletService";

import { MongoReservePayoutTransaction } from "../services/MongoReservePayoutTransaction";

import { MongoApprovePayoutTransaction } from "../services/MongoApprovePayoutTransaction";

import { MongoRejectPayoutTransaction } from "../services/MongoRejectPayoutTransaction";

import { MongoSettlePayoutTransaction } from "../services/MongoSettlePayoutTransaction";

// ============================================
// TEACHER FINANCE CONTROLLERS
// ============================================

import { GetTeacherFinanceSummaryController } from "../../presentation/controllers/finance/GetTeacherFinanceSummaryController";

import { GetTeacherEarningsController } from "../../presentation/controllers/finance/GetTeacherEarningsController";

import { GetTeacherWalletController } from "../../presentation/controllers/finance/GetTeacherWalletController";

import { GetTeacherWalletTransactionsController } from "../../presentation/controllers/finance/GetTeacherWalletTransactionsController";

import { GetTeacherPayoutRequestsController } from "../../presentation/controllers/finance/GetTeacherPayoutRequestsController";

// ============================================
// ADMIN FINANCE CONTROLLERS
// ============================================

import { GetAdminFinanceSummaryController } from "../../presentation/controllers/finance/GetAdminFinanceSummaryController";

import { GetAdminEarningsController } from "../../presentation/controllers/finance/GetAdminEarningsController";

import { GetAdminPayoutRequestsController } from "../../presentation/controllers/finance/GetAdminPayoutRequestsController";

// ============================================
// PAYOUT CONTROLLERS
// ============================================

import { CreatePayoutRequestController } from "../../presentation/controllers/finance/CreatePayoutRequestController";

import { ApprovePayoutController } from "../../presentation/controllers/finance/ApprovePayoutController";

import { RejectPayoutController } from "../../presentation/controllers/finance/RejectPayoutController";

import { SettlePayoutController } from "../../presentation/controllers/finance/SettlePayoutController";

// ============================================
// TRANSACTION SERVICE INSTANCES
// ============================================

const payoutWalletService =
    new MongoPayoutWalletService();

const reservePayoutTransaction =
    new MongoReservePayoutTransaction(
        payoutWalletService,
    );

const approvePayoutTransaction =
    new MongoApprovePayoutTransaction();

const rejectPayoutTransaction =
    new MongoRejectPayoutTransaction(
        payoutWalletService,
    );

const settlePayoutTransaction =
    new MongoSettlePayoutTransaction(
        payoutWalletService,
    );

// ============================================
// TEACHER FINANCE USE CASE INSTANCES
// ============================================

const getTeacherFinanceSummaryUseCase =
    new GetTeacherFinanceSummaryUseCase(
        teacherEarningRepository,
    );

const getTeacherEarningsUseCase =
    new GetTeacherEarningsUseCase(
        teacherEarningRepository,
    );

const getTeacherWalletUseCase =
    new GetTeacherWalletUseCase(
        walletRepository,
    );

const getTeacherWalletTransactionsUseCase =
    new GetTeacherWalletTransactionsUseCase(
        walletTransactionRepository,
    );

const getTeacherPayoutRequestsUseCase =
    new GetTeacherPayoutRequestsUseCase(
        payoutRequestRepository,
    );

// ============================================
// ADMIN FINANCE USE CASE INSTANCES
// ============================================

const getAdminFinanceSummaryUseCase =
    new GetAdminFinanceSummaryUseCase(
        teacherEarningRepository,
    );

const getAdminEarningsUseCase =
    new GetAdminEarningsUseCase(
        teacherEarningRepository,
    );

const getAdminPayoutRequestsUseCase =
    new GetAdminPayoutRequestsUseCase(
        payoutRequestRepository,
    );

// ============================================
// PAYOUT USE CASE INSTANCES
// ============================================

const createPayoutRequestUseCase =
    new CreatePayoutRequestUseCase(
        reservePayoutTransaction,
    );

const approvePayoutUseCase =
    new ApprovePayoutUseCase(
        approvePayoutTransaction,
    );

const rejectPayoutUseCase =
    new RejectPayoutUseCase(
        rejectPayoutTransaction,
    );

const settlePayoutUseCase =
    new SettlePayoutUseCase(
        settlePayoutTransaction,
    );

// ============================================
// TEACHER FINANCE CONTROLLER INSTANCES
// ============================================

const getTeacherFinanceSummaryController =
    new GetTeacherFinanceSummaryController(
        getTeacherFinanceSummaryUseCase,
    );

const getTeacherEarningsController =
    new GetTeacherEarningsController(
        getTeacherEarningsUseCase,
    );

const getTeacherWalletController =
    new GetTeacherWalletController(
        getTeacherWalletUseCase,
    );

const getTeacherWalletTransactionsController =
    new GetTeacherWalletTransactionsController(
        getTeacherWalletTransactionsUseCase,
    );

const getTeacherPayoutRequestsController =
    new GetTeacherPayoutRequestsController(
        getTeacherPayoutRequestsUseCase,
    );

// ============================================
// ADMIN FINANCE CONTROLLER INSTANCES
// ============================================

const getAdminFinanceSummaryController =
    new GetAdminFinanceSummaryController(
        getAdminFinanceSummaryUseCase,
    );

const getAdminEarningsController =
    new GetAdminEarningsController(
        getAdminEarningsUseCase,
    );

const getAdminPayoutRequestsController =
    new GetAdminPayoutRequestsController(
        getAdminPayoutRequestsUseCase,
    );

// ============================================
// PAYOUT CONTROLLER INSTANCES
// ============================================

const createPayoutRequestController =
    new CreatePayoutRequestController(
        createPayoutRequestUseCase,
    );

const approvePayoutController =
    new ApprovePayoutController(
        approvePayoutUseCase,
    );

const rejectPayoutController =
    new RejectPayoutController(
        rejectPayoutUseCase,
    );

const settlePayoutController =
    new SettlePayoutController(
        settlePayoutUseCase,
    );

// ============================================
// TEACHER FINANCE CONTROLLER GROUP
// ============================================

export const teacherFinanceControllers = {

    getSummary:
        getTeacherFinanceSummaryController,

    getEarnings:
        getTeacherEarningsController,

    getWallet:
        getTeacherWalletController,

    getWalletTransactions:
        getTeacherWalletTransactionsController,

    getPayouts:
        getTeacherPayoutRequestsController,

    createPayout:
        createPayoutRequestController,
};

// ============================================
// ADMIN FINANCE CONTROLLER GROUP
// ============================================

export const adminFinanceControllers = {

    getSummary:
        getAdminFinanceSummaryController,

    getEarnings:
        getAdminEarningsController,

    getPayouts:
        getAdminPayoutRequestsController,

    approvePayout:
        approvePayoutController,

    rejectPayout:
        rejectPayoutController,

    settlePayout:
        settlePayoutController,
};