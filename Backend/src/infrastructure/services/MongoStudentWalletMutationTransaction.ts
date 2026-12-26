import type { ClientSession } from "mongoose";

import {
    IStudentWalletMutationTransaction,
    StudentWalletMutationInput,
    StudentWalletMutationResult,
} from "../../application/interfaces/services/IStudentWalletMutationTransaction";

import { StudentWalletPolicy } from "../../domain/policies/StudentWalletPolicy";

import { StudentWalletTransactionType } from "../../shared/enums/StudentWalletTransactionType";

import {
    StudentWalletModel,
    StudentWalletDocument,
} from "../database/models/StudentWalletModel";

import { StudentWalletTransactionModel } from "../database/models/StudentWalletTransactionModel";

import { StudentWalletPersistenceMapper } from "../mappers/StudentWalletPersistenceMapper";

import { StudentWalletTransactionPersistenceMapper } from "../mappers/StudentWalletTransactionPersistenceMapper";

import { AppError } from "../../shared/errors/AppError";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoStudentWalletMutationTransaction
    implements
    IStudentWalletMutationTransaction<ClientSession> {
    // ============================================
    // EXECUTE WALLET MUTATION
    // ============================================

    async execute(
        input: StudentWalletMutationInput,

        context: ClientSession,
    ): Promise<StudentWalletMutationResult> {
        // ============================================
        // REQUIRE ACTIVE DATABASE TRANSACTION
        // ============================================

        if (!context.inTransaction()) {
            throw new Error(
                "Student wallet mutation requires an active database transaction",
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
            `${input.type}:${referenceId}`;

        // ============================================
        // CHECK EXISTING TRANSACTION
        // ============================================

        const existingTransaction =
            await StudentWalletTransactionModel.findOne({
                idempotencyKey,
            })
                .session(context)
                .exec();

        if (existingTransaction) {
            // Verify that the existing transaction
            // represents the same financial operation.

            if (
                existingTransaction.userId.toString() !== userId ||
                existingTransaction.type !== input.type ||
                existingTransaction.amount !== input.amount ||
                existingTransaction.referenceId !== referenceId ||
                existingTransaction.currency !== "INR"
            ) {
                throw new AppError(
                    "Wallet transaction reference has already been used",
                    HttpStatusCode.CONFLICT,
                );
            }

            const existingWallet =
                await StudentWalletModel.findOne({
                    _id: existingTransaction.walletId,

                    userId,
                })
                    .session(context)
                    .exec();

            if (!existingWallet) {
                throw new Error(
                    "Existing wallet transaction has no corresponding wallet",
                );
            }

            const wallet =
                StudentWalletPersistenceMapper.toDomain(
                    existingWallet,
                );

            StudentWalletPolicy.validate(wallet);

            return {
                wallet,

                transaction:
                    StudentWalletTransactionPersistenceMapper.toDomain(
                        existingTransaction,
                    ),

                alreadyApplied: true,
            };
        }

        // ============================================
        // GET OR CREATE WALLET
        // ============================================

        const walletDocument =
            await this.getOrCreateWallet(
                userId,
                context,
            );

        const wallet =
            StudentWalletPersistenceMapper.toDomain(
                walletDocument,
            );

        // ============================================
        // APPLY FINANCIAL POLICY
        // ============================================

        const mutation =
            StudentWalletPolicy.apply(
                wallet,

                input.type,

                input.amount,
            );

        // ============================================
        // UPDATE WALLET BALANCE
        // ============================================

        const updatedWallet =
            await StudentWalletModel.findOneAndUpdate(
                {
                    _id: walletDocument._id,

                    userId,

                    currency: "INR",

                    availableBalance:
                        wallet.availableBalance,

                    totalRecharged:
                        wallet.totalRecharged,

                    totalRefunded:
                        wallet.totalRefunded,

                    totalSpent:
                        wallet.totalSpent,

                    totalRechargeReversed:
                        wallet.totalRechargeReversed,
                },
                {
                    $set: {
                        availableBalance:
                            mutation.balances.availableBalance,

                        totalRecharged:
                            mutation.balances.totalRecharged,

                        totalRefunded:
                            mutation.balances.totalRefunded,

                        totalSpent:
                            mutation.balances.totalSpent,

                        totalRechargeReversed:
                            mutation.balances.totalRechargeReversed,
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
                "Wallet balance changed during the transaction",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // VALIDATE UPDATED WALLET
        // ============================================

        const updatedDomainWallet =
            StudentWalletPersistenceMapper.toDomain(
                updatedWallet,
            );

        StudentWalletPolicy.validate(
            updatedDomainWallet,
        );

        // ============================================
        // CREATE WALLET LEDGER ENTRY
        // ============================================

        const [transactionDocument] =
            await StudentWalletTransactionModel.create(
                [
                    {
                        walletId: updatedWallet._id,

                        userId,

                        type: mutation.type,

                        amount: mutation.amount,

                        balanceChange:
                            mutation.balanceChange,

                        balanceBefore:
                            mutation.balanceBefore,

                        balanceAfter:
                            mutation.balanceAfter,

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
        // RETURN MUTATION RESULT
        // ============================================

        return {
            wallet: updatedDomainWallet,

            transaction:
                StudentWalletTransactionPersistenceMapper.toDomain(
                    transactionDocument,
                ),

            alreadyApplied: false,
        };
    }

    // ============================================
    // GET OR CREATE WALLET WITHIN TRANSACTION
    // ============================================

    private async getOrCreateWallet(
        userId: string,

        context: ClientSession,
    ): Promise<StudentWalletDocument> {
        const existingWallet =
            await StudentWalletModel.findOne({
                userId,
            })
                .session(context)
                .exec();

        if (existingWallet) {
            return existingWallet;
        }

        const [createdWallet] =
            await StudentWalletModel.create(
                [
                    {
                        userId,

                        availableBalance: 0,

                        totalRecharged: 0,

                        totalRefunded: 0,

                        totalSpent: 0,

                        totalRechargeReversed: 0,

                        currency: "INR",
                    },
                ],
                {
                    session: context,
                },
            );

        return createdWallet;
    }

    // ============================================
    // VALIDATE MUTATION INPUT
    // ============================================

    private validateInput(
        input: StudentWalletMutationInput,
    ): void {
        const objectIdPattern =
            /^[a-f\d]{24}$/i;

        if (
            typeof input.userId !== "string" ||
            !objectIdPattern.test(input.userId)
        ) {
            throw new AppError(
                "Invalid student wallet user ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            typeof input.referenceId !== "string" ||
            !objectIdPattern.test(input.referenceId)
        ) {
            throw new AppError(
                "Invalid wallet transaction reference ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            !Object.values(
                StudentWalletTransactionType,
            ).includes(input.type)
        ) {
            throw new AppError(
                "Invalid student wallet transaction type",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        StudentWalletPolicy.validateAmount(
            input.amount,
        );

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