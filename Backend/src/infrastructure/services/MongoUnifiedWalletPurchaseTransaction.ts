import type { ClientSession } from "mongoose";

import {
    IUnifiedWalletPurchaseTransaction,
    UnifiedWalletPurchaseInput,
    UnifiedWalletPurchaseResult,
    UnifiedWalletPurchaseType,
} from "../../application/interfaces/services/IUnifiedWalletPurchaseTransaction";

import { IStudentWalletMutationTransaction } from "../../application/interfaces/services/IStudentWalletMutationTransaction";

import { ITeacherWalletPurchaseTransaction } from "../../application/interfaces/services/ITeacherWalletPurchaseTransaction";

import { WalletPurchasePolicy } from "../../domain/policies/WalletPurchasePolicy";

import { StudentWalletPolicy } from "../../domain/policies/StudentWalletPolicy";

import { TeacherWalletPurchaseType } from "../../domain/policies/TeacherWalletPurchasePolicy";

import { StudentWalletTransactionType } from "../../shared/enums/StudentWalletTransactionType";

import { WalletTransactionType } from "../../shared/enums/WalletTransactionType";

import { UserRole } from "../../shared/enums/UserRole";

import { UserStatus } from "../../shared/enums/UserStatus";

import { UserModel } from "../database/models/UserModel";

import { StudentWalletModel } from "../database/models/StudentWalletModel";

import { WalletModel } from "../database/models/WalletModel";

import { StudentWalletTransactionModel } from "../database/models/StudentWalletTransactionModel";

import { WalletTransactionModel } from "../database/models/WalletTransactionModel";

import { StudentWalletPersistenceMapper } from "../mappers/StudentWalletPersistenceMapper";

import { WalletPersistenceMapper } from "../mappers/WalletPersistenceMapper";

import { AppError } from "../../shared/errors/AppError";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoUnifiedWalletPurchaseTransaction
    implements IUnifiedWalletPurchaseTransaction<ClientSession> {
    constructor(
        private readonly _studentWalletMutationTransaction:
            IStudentWalletMutationTransaction<ClientSession>,

        private readonly _teacherWalletPurchaseTransaction:
            ITeacherWalletPurchaseTransaction<ClientSession>,
    ) { }

    // ============================================
    // EXECUTE UNIFIED WALLET PURCHASE
    // ============================================

    async execute(
        input: UnifiedWalletPurchaseInput,

        context: ClientSession,
    ): Promise<UnifiedWalletPurchaseResult> {
        // ============================================
        // REQUIRE ACTIVE DATABASE TRANSACTION
        // ============================================

        if (!context.inTransaction()) {
            throw new Error(
                "Unified wallet purchase requires an active database transaction",
            );
        }

        // ============================================
        // VALIDATE AND NORMALIZE INPUT
        // ============================================

        this.validateInput(input);

        const userId =
            input.userId.toLowerCase();

        const referenceId =
            input.referenceId.toLowerCase();

        const description =
            input.description.trim();

        // ============================================
        // FIND AND VALIDATE USER
        // ============================================

        const user = await UserModel.findById(userId)
            .session(context)
            .exec();

        if (!user) {
            throw new AppError(
                "User not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        if (
            user.status !== UserStatus.ACTIVE ||
            !user.isVerified
        ) {
            throw new AppError(
                "Your account is not eligible for wallet purchases",
                HttpStatusCode.FORBIDDEN,
            );
        }

        WalletPurchasePolicy.validateRole(user.role);

        // ============================================
        // PREVENT REAPPLYING EXISTING PAYMENT DEBITS
        // ============================================

        const existingStudentDebit =
            await StudentWalletTransactionModel.exists({
                referenceId,

                type: {
                    $in: [
                        StudentWalletTransactionType.COURSE_PURCHASE,

                        StudentWalletTransactionType.LIVE_SESSION_PURCHASE,

                        StudentWalletTransactionType.SUBSCRIPTION_PURCHASE,
                    ],
                },
            })
                .session(context)
                .exec();

        const existingTeacherDebit =
            await WalletTransactionModel.exists({
                idempotencyKey:
                    `teacher-wallet-purchase:${referenceId}`,
            })
                .session(context)
                .exec();

        if (
            existingStudentDebit ||
            existingTeacherDebit
        ) {
            throw new AppError(
                "Wallet purchase has already been applied",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // FIND RECHARGE AND REFUND WALLET
        // ============================================

        const studentWalletDocument =
            await StudentWalletModel.findOne({
                userId,
            })
                .session(context)
                .exec();

        const studentWallet =
            studentWalletDocument
                ? StudentWalletPersistenceMapper.toDomain(
                    studentWalletDocument,
                )
                : null;

        // ============================================
        // FIND TEACHER EARNINGS WALLET
        // ============================================

        const teacherWalletDocument =
            user.role === UserRole.TEACHER
                ? await WalletModel.findOne({
                    userId,
                })
                    .session(context)
                    .exec()
                : null;

        const teacherWallet =
            teacherWalletDocument
                ? WalletPersistenceMapper.toDomain(
                    teacherWalletDocument,
                )
                : null;

        // ============================================
        // CALCULATE PURCHASE ALLOCATION
        // ============================================

        const allocation =
            WalletPurchasePolicy.allocate({
                role: user.role,

                amount: input.amount,

                studentWallet,

                teacherWallet,
            });

        // ============================================
        // PREPARE PURCHASE TRANSACTION RESULTS
        // ============================================

        let studentWalletTransaction:
            UnifiedWalletPurchaseResult["studentWalletTransaction"] =
            null;

        let teacherWalletTransaction:
            UnifiedWalletPurchaseResult["teacherWalletTransaction"] =
            null;

        // ============================================
        // PRIORITY 1: DEBIT RECHARGE/REFUND BALANCE
        // ============================================

        if (allocation.studentWalletDebit > 0) {
            const studentResult =
                await this._studentWalletMutationTransaction.execute(
                    {
                        userId,

                        type: input.type,

                        amount:
                            allocation.studentWalletDebit,

                        referenceId,

                        description,
                    },
                    context,
                );

            if (studentResult.alreadyApplied) {
                throw new AppError(
                    "Student wallet purchase has already been applied",
                    HttpStatusCode.CONFLICT,
                );
            }

            // ============================================
            // VALIDATE STUDENT WALLET DEDUCTION
            // ============================================

            if (
                studentResult.transaction.amount !==
                allocation.studentWalletDebit ||
                studentResult.transaction.balanceChange !==
                -allocation.studentWalletDebit ||
                studentResult.transaction.balanceBefore !==
                allocation.studentWalletBalanceBefore ||
                studentResult.transaction.balanceAfter !==
                allocation.studentWalletBalanceAfter ||
                studentResult.wallet.availableBalance !==
                allocation.studentWalletBalanceAfter
            ) {
                throw new Error(
                    "Student wallet purchase allocation is inconsistent",
                );
            }

            studentWalletTransaction =
                studentResult.transaction;
        }

        // ============================================
        // PRIORITY 2: DEBIT AVAILABLE TEACHER EARNINGS
        // ============================================

        if (allocation.teacherWalletDebit > 0) {
            if (user.role !== UserRole.TEACHER) {
                throw new AppError(
                    "Teacher earnings cannot be used by this account",
                    HttpStatusCode.FORBIDDEN,
                );
            }

            const teacherResult =
                await this._teacherWalletPurchaseTransaction.execute(
                    {
                        userId,

                        type:
                            this.getTeacherPurchaseType(input.type),

                        amount:
                            allocation.teacherWalletDebit,

                        referenceId,

                        description,
                    },
                    context,
                );

            if (teacherResult.alreadyApplied) {
                throw new AppError(
                    "Teacher wallet purchase has already been applied",
                    HttpStatusCode.CONFLICT,
                );
            }

            // ============================================
            // VALIDATE TEACHER WALLET DEDUCTION
            // ============================================

            if (
                teacherResult.transaction.amount !==
                allocation.teacherWalletDebit ||
                teacherResult.transaction.availableBalanceChange !==
                -allocation.teacherWalletDebit ||
                teacherResult.transaction.pendingBalanceChange !== 0 ||
                teacherResult.transaction.reservedBalanceChange !== 0 ||
                teacherResult.transaction.availableBalanceAfter !==
                allocation.teacherWalletBalanceAfter ||
                teacherResult.wallet.availableBalance !==
                allocation.teacherWalletBalanceAfter
            ) {
                throw new Error(
                    "Teacher wallet purchase allocation is inconsistent",
                );
            }

            teacherWalletTransaction =
                teacherResult.transaction;
        }

        // ============================================
        // VALIDATE COMPLETE PURCHASE DEDUCTION
        // ============================================

        const studentDebit =
            studentWalletTransaction?.amount ?? 0;

        const teacherDebit =
            teacherWalletTransaction?.amount ?? 0;

        if (
            studentDebit !== allocation.studentWalletDebit ||
            teacherDebit !== allocation.teacherWalletDebit ||
            studentDebit + teacherDebit !== input.amount
        ) {
            throw new Error(
                "Unified wallet purchase amount is inconsistent",
            );
        }

        // ============================================
        // RETURN PURCHASE RESULT
        // ============================================

        return {
            allocation,

            studentWalletTransaction,

            teacherWalletTransaction,
        };
    }

    // ============================================
    // MAP TEACHER PURCHASE TRANSACTION TYPE
    // ============================================

    private getTeacherPurchaseType(
        type: UnifiedWalletPurchaseType,
    ): TeacherWalletPurchaseType {
        switch (type) {
            case StudentWalletTransactionType.COURSE_PURCHASE:
                return WalletTransactionType.COURSE_PURCHASE;

            case StudentWalletTransactionType.LIVE_SESSION_PURCHASE:
                return WalletTransactionType.LIVE_SESSION_PURCHASE;

            case StudentWalletTransactionType.SUBSCRIPTION_PURCHASE:
                return WalletTransactionType.SUBSCRIPTION_PURCHASE;

            default:
                throw new AppError(
                    "Unsupported wallet purchase type",
                    HttpStatusCode.BAD_REQUEST,
                );
        }
    }

    // ============================================
    // VALIDATE PURCHASE INPUT
    // ============================================

    private validateInput(
        input: UnifiedWalletPurchaseInput,
    ): void {
        const objectIdPattern =
            /^[a-f\d]{24}$/i;

        if (
            typeof input.userId !== "string" ||
            !objectIdPattern.test(input.userId)
        ) {
            throw new AppError(
                "Invalid wallet user ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            typeof input.referenceId !== "string" ||
            !objectIdPattern.test(input.referenceId)
        ) {
            throw new AppError(
                "Invalid wallet purchase reference",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        StudentWalletPolicy.validateAmount(
            input.amount,
        );

        // Validate that the purchase type is supported.
        this.getTeacherPurchaseType(input.type);

        if (
            typeof input.description !== "string" ||
            input.description.trim().length === 0 ||
            input.description.trim().length > 500
        ) {
            throw new AppError(
                "Invalid wallet transaction description",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }
}