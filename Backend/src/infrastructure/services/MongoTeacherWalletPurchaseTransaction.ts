import type { ClientSession } from "mongoose";

import {
    ITeacherWalletPurchaseTransaction,
    TeacherWalletPurchaseInput,
    TeacherWalletPurchaseResult,
} from "../../application/interfaces/services/ITeacherWalletPurchaseTransaction";

import { TeacherWalletPurchasePolicy } from "../../domain/policies/TeacherWalletPurchasePolicy";

import { StudentWalletPolicy } from "../../domain/policies/StudentWalletPolicy";

import { WalletPolicy } from "../../domain/policies/WalletPolicy";

import { WalletModel } from "../database/models/WalletModel";

import { WalletTransactionModel } from "../database/models/WalletTransactionModel";

import { WalletPersistenceMapper } from "../mappers/WalletPersistenceMapper";

import { WalletTransactionPersistenceMapper } from "../mappers/WalletTransactionPersistenceMapper";

import { AppError } from "../../shared/errors/AppError";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoTeacherWalletPurchaseTransaction
    implements ITeacherWalletPurchaseTransaction<ClientSession> {
    // ============================================
    // EXECUTE TEACHER WALLET PURCHASE
    // ============================================

    async execute(
        input: TeacherWalletPurchaseInput,

        context: ClientSession,
    ): Promise<TeacherWalletPurchaseResult> {
        // ============================================
        // REQUIRE ACTIVE DATABASE TRANSACTION
        // ============================================

        if (!context.inTransaction()) {
            throw new Error(
                "Teacher wallet purchase requires an active database transaction",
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

        const idempotencyKey =
            `teacher-wallet-purchase:${referenceId}`;

        // ============================================
        // CHECK EXISTING PURCHASE TRANSACTION
        // ============================================

        const existingTransaction =
            await WalletTransactionModel.findOne({
                idempotencyKey,
            })
                .session(context)
                .exec();

        if (existingTransaction) {
            // ============================================
            // VALIDATE EXISTING PURCHASE IDENTITY
            // ============================================

            if (
                existingTransaction.userId.toString() !== userId ||
                existingTransaction.referenceId.toString() !==
                referenceId ||
                existingTransaction.type !== input.type ||
                existingTransaction.amount !== input.amount ||
                existingTransaction.currency !== "INR" ||
                existingTransaction.availableBalanceChange !==
                -input.amount ||
                existingTransaction.pendingBalanceChange !== 0 ||
                existingTransaction.reservedBalanceChange !== 0
            ) {
                throw new AppError(
                    "Teacher wallet purchase reference has already been used",
                    HttpStatusCode.CONFLICT,
                );
            }

            // ============================================
            // FIND EXISTING WALLET
            // ============================================

            const existingWallet =
                await WalletModel.findOne({
                    _id: existingTransaction.walletId,

                    userId,
                })
                    .session(context)
                    .exec();

            if (!existingWallet) {
                throw new Error(
                    "Existing purchase transaction has no corresponding wallet",
                );
            }

            const wallet =
                WalletPersistenceMapper.toDomain(
                    existingWallet,
                );

            WalletPolicy.validate(wallet);

            // ============================================
            // RETURN PREVIOUSLY APPLIED PURCHASE
            // ============================================

            return {
                wallet,

                transaction:
                    WalletTransactionPersistenceMapper.toDomain(
                        existingTransaction,
                    ),

                alreadyApplied: true,
            };
        }

        // ============================================
        // FIND TEACHER EARNINGS WALLET
        // ============================================

        const walletDocument =
            await WalletModel.findOne({
                userId,
            })
                .session(context)
                .exec();

        if (!walletDocument) {
            throw new AppError(
                "Insufficient available teacher earnings",
                HttpStatusCode.CONFLICT,
            );
        }

        const wallet =
            WalletPersistenceMapper.toDomain(
                walletDocument,
            );

        // ============================================
        // APPLY PURCHASE FINANCIAL POLICY
        // ============================================

        const mutation =
            TeacherWalletPurchasePolicy.apply(
                wallet,

                input.type,

                input.amount,
            );

        const totalSpent =
            WalletPolicy.getTotalSpent(wallet);

        // ============================================
        // ATOMIC TEACHER WALLET UPDATE
        // ============================================

        const updatedWallet =
            await WalletModel.findOneAndUpdate(
                {
                    _id: walletDocument._id,

                    userId,

                    currency: "INR",

                    availableBalance:
                        wallet.availableBalance,

                    pendingBalance:
                        wallet.pendingBalance,

                    reservedBalance:
                        wallet.reservedBalance,

                    totalEarned:
                        wallet.totalEarned,

                    totalReversed:
                        wallet.totalReversed,

                    totalWithdrawn:
                        wallet.totalWithdrawn,

                    // Support existing wallets without totalSpent.
                    ...(totalSpent === 0
                        ? {
                            $or: [
                                { totalSpent: 0 },
                                { totalSpent: { $exists: false } },
                            ],
                        }
                        : {
                            totalSpent,
                        }),
                },
                {
                    $set: {
                        availableBalance:
                            mutation.balances.availableBalance,

                        totalSpent:
                            mutation.balances.totalSpent,
                    },
                },
                {
                    returnDocument: "after",

                    runValidators: true,

                    session: context,
                },
            ).exec();

        if (!updatedWallet) {
            throw new AppError(
                "Teacher wallet balance changed during the purchase",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // VALIDATE UPDATED WALLET
        // ============================================

        const updatedDomainWallet =
            WalletPersistenceMapper.toDomain(
                updatedWallet,
            );

        WalletPolicy.validate(
            updatedDomainWallet,
        );

        // ============================================
        // CREATE PURCHASE LEDGER ENTRY
        // ============================================

        const [transactionDocument] =
            await WalletTransactionModel.create(
                [
                    {
                        walletId: updatedWallet._id,

                        userId,

                        type: mutation.type,

                        amount: mutation.amount,

                        availableBalanceChange:
                            mutation.availableBalanceChange,

                        pendingBalanceChange:
                            mutation.pendingBalanceChange,

                        reservedBalanceChange:
                            mutation.reservedBalanceChange,

                        availableBalanceAfter:
                            updatedDomainWallet.availableBalance,

                        pendingBalanceAfter:
                            updatedDomainWallet.pendingBalance,

                        reservedBalanceAfter:
                            updatedDomainWallet.reservedBalance,

                        referenceId,

                        idempotencyKey,

                        description,

                        currency: "INR",
                    },
                ],
                {
                    session: context,
                },
            );

        // ============================================
        // RETURN PURCHASE RESULT
        // ============================================

        return {
            wallet: updatedDomainWallet,

            transaction:
                WalletTransactionPersistenceMapper.toDomain(
                    transactionDocument,
                ),

            alreadyApplied: false,
        };
    }

    // ============================================
    // VALIDATE PURCHASE INPUT
    // ============================================

    private validateInput(
        input: TeacherWalletPurchaseInput,
    ): void {
        const objectIdPattern =
            /^[a-f\d]{24}$/i;

        // ============================================
        // VALIDATE USER ID
        // ============================================

        if (
            typeof input.userId !== "string" ||
            !objectIdPattern.test(input.userId)
        ) {
            throw new AppError(
                "Invalid teacher wallet user ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        // ============================================
        // VALIDATE PURCHASE REFERENCE
        // ============================================

        if (
            typeof input.referenceId !== "string" ||
            !objectIdPattern.test(input.referenceId)
        ) {
            throw new AppError(
                "Invalid teacher wallet purchase reference",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        // ============================================
        // VALIDATE PURCHASE TYPE
        // ============================================

        TeacherWalletPurchasePolicy.validateType(
            input.type,
        );

        // ============================================
        // VALIDATE PURCHASE AMOUNT
        // ============================================

        StudentWalletPolicy.validateAmount(
            input.amount,
        );

        // ============================================
        // VALIDATE TRANSACTION DESCRIPTION
        // ============================================

        if (
            typeof input.description !== "string" ||
            input.description.trim().length === 0 ||
            input.description.trim().length > 500
        ) {
            throw new AppError(
                "Invalid teacher wallet purchase description",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }
}