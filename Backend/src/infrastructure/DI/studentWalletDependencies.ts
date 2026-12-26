// ============================================
// REPOSITORIES
// ============================================

import { MongoStudentWalletRepository } from "../repositories/MongoStudentWalletRepository";

import { MongoStudentWalletTransactionRepository } from "../repositories/MongoStudentWalletTransactionRepository";

// ============================================
// TRANSACTION SERVICES
// ============================================

import { MongoStudentWalletMutationTransaction } from "../services/MongoStudentWalletMutationTransaction";

// ============================================
// USE CASES
// ============================================

import { GetStudentWalletUseCase } from "../../application/use-cases/studentWallet/GetStudentWalletUseCase";

import { GetStudentWalletTransactionsUseCase } from "../../application/use-cases/studentWallet/GetStudentWalletTransactionsUseCase";

// ============================================
// CONTROLLERS
// ============================================

import { GetStudentWalletController } from "../../presentation/controllers/studentWallet/GetStudentWalletController";

import { GetStudentWalletTransactionsController } from "../../presentation/controllers/studentWallet/GetStudentWalletTransactionsController";

// ============================================
// INITIALIZE REPOSITORIES
// ============================================

export const studentWalletRepository =
    new MongoStudentWalletRepository();

export const studentWalletTransactionRepository =
    new MongoStudentWalletTransactionRepository();

// ============================================
// INITIALIZE TRANSACTION SERVICE
// ============================================

export const studentWalletMutationTransaction =
    new MongoStudentWalletMutationTransaction();

// ============================================
// INITIALIZE USE CASES
// ============================================

export const getStudentWalletUseCase =
    new GetStudentWalletUseCase(
        studentWalletRepository,
    );

export const getStudentWalletTransactionsUseCase =
    new GetStudentWalletTransactionsUseCase(
        studentWalletTransactionRepository,
    );

// ============================================
// INITIALIZE CONTROLLERS
// ============================================

export const getStudentWalletController =
    new GetStudentWalletController(
        getStudentWalletUseCase,
    );

export const getStudentWalletTransactionsController =
    new GetStudentWalletTransactionsController(
        getStudentWalletTransactionsUseCase,
    );

// ============================================
// EXPORT CONTROLLER GROUP
// ============================================

export const studentWalletControllers = {
    getWallet:
        getStudentWalletController,

    getTransactions:
        getStudentWalletTransactionsController,
};