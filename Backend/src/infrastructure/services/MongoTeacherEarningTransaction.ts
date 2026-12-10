import { ClientSession } from "mongoose";

import { RecordTeacherEarningInput } from "../../application/interfaces/services/RecordTeacherEarningInput";

import { IMongoTeacherEarningTransaction } from "./IMongoTeacherEarningTransaction";

import { CommissionPolicy } from "../../domain/policies/CommissionPolicy";

import { EarningStatus } from "../../shared/enums/EarningStatus";

import { WalletTransactionType } from "../../shared/enums/WalletTransactionType";

import { TeacherEarningModel } from "../database/models/TeacherEarningModel";

import { WalletModel } from "../database/models/WalletModel";

import { WalletTransactionModel } from "../database/models/WalletTransactionModel";

export class MongoTeacherEarningTransaction
    implements IMongoTeacherEarningTransaction {

    async execute(
        input: RecordTeacherEarningInput,
        session: ClientSession,
    ): Promise<void> {

        // ============================================
        // VALIDATE TRANSACTION SESSION
        // ============================================

        if (!session.inTransaction()) {
            throw new Error(
                "An active database transaction is required",
            );
        }

        // ============================================
        // VALIDATE FINANCIAL INPUT
        // ============================================

        if (input.currency !== "INR") {
            throw new Error(
                "Unsupported earning currency",
            );
        }

        if (input.teacherId === input.learnerId) {
            throw new Error(
                "Teachers cannot earn from their own purchases",
            );
        }

        if (
            input.status !== EarningStatus.AVAILABLE &&
            input.status !== EarningStatus.PENDING
        ) {
            throw new Error(
                "Invalid initial earning status",
            );
        }

        // ============================================
        // CALCULATE COMMISSION
        // ============================================

        const commission =
            CommissionPolicy.calculate(
                input.grossAmount,
            );

        // ============================================
        // PREVENT DUPLICATE EARNINGS
        // ============================================

        const existingEarning =
            await TeacherEarningModel.findOne({
                paymentId: input.paymentId,
            }).session(session);

        if (existingEarning) {

            if (
                existingEarning.teacherId.toString() !==
                input.teacherId ||

                existingEarning.learnerId.toString() !==
                input.learnerId ||

                existingEarning.sourceType !==
                input.sourceType ||

                existingEarning.sourceId.toString() !==
                input.sourceId ||

                existingEarning.grossAmount !==
                input.grossAmount ||

                existingEarning.currency !==
                input.currency ||

                existingEarning.commissionAmount !==
                commission.commissionAmount ||

                existingEarning.teacherAmount !==
                commission.teacherAmount
            ) {
                throw new Error(
                    "Existing earning does not match payment",
                );
            }

            const existingTransaction =
                await WalletTransactionModel.findOne({
                    idempotencyKey:
                        `earning-credit:${input.paymentId}`,
                }).session(session);

            if (
                !existingTransaction ||

                existingTransaction.referenceId.toString() !==
                existingEarning._id.toString() ||

                existingTransaction.userId.toString() !==
                input.teacherId ||

                existingTransaction.amount !==
                commission.teacherAmount ||

                existingTransaction.type !==
                WalletTransactionType.EARNING_CREDIT
            ) {
                throw new Error(
                    "Existing earning has an inconsistent wallet transaction",
                );
            }

            return;
        }

        // ============================================
        // DETERMINE BALANCE DISTRIBUTION
        // ============================================

        const isAvailable =
            input.status === EarningStatus.AVAILABLE;

        const availableCredit = isAvailable
            ? commission.teacherAmount
            : 0;

        const pendingCredit = isAvailable
            ? 0
            : commission.teacherAmount;

        const now = new Date();

        // ============================================
        // CREATE TEACHER EARNING
        // ============================================

        const [earningDocument] =
            await TeacherEarningModel.create(
                [
                    {
                        paymentId: input.paymentId,

                        sourceType: input.sourceType,
                        sourceId: input.sourceId,

                        teacherId: input.teacherId,
                        learnerId: input.learnerId,

                        grossAmount:
                            commission.grossAmount,

                        commissionPercentage:
                            commission.commissionPercentage,

                        commissionAmount:
                            commission.commissionAmount,

                        teacherAmount:
                            commission.teacherAmount,

                        currency: commission.currency,

                        status: input.status,

                        availableAt: isAvailable
                            ? now
                            : undefined,
                    },
                ],
                { session },
            );

        // ============================================
        // FIND OR CREATE TEACHER WALLET
        // ============================================

        let walletDocument =
            await WalletModel.findOne({
                userId: input.teacherId,
            }).session(session);

        if (!walletDocument) {

            const [createdWallet] =
                await WalletModel.create(
                    [
                        {
                            userId: input.teacherId,

                            availableBalance: 0,
                            pendingBalance: 0,
                            reservedBalance: 0,

                            totalEarned: 0,
                            totalReversed: 0,
                            totalWithdrawn: 0,

                            currency: "INR",
                        },
                    ],
                    { session },
                );

            walletDocument = createdWallet;
        }

        // ============================================
        // VALIDATE CURRENT WALLET
        // ============================================

        const currentValues = [
            walletDocument.availableBalance,
            walletDocument.pendingBalance,
            walletDocument.reservedBalance,
            walletDocument.totalEarned,
            walletDocument.totalReversed,
            walletDocument.totalWithdrawn,
        ];

        if (
            walletDocument.currency !== "INR" ||

            currentValues.some(
                (value) =>
                    !Number.isSafeInteger(value) ||
                    value < 0,
            )
        ) {
            throw new Error(
                "Invalid wallet financial state",
            );
        }

        const currentBalance =
            walletDocument.availableBalance +
            walletDocument.pendingBalance +
            walletDocument.reservedBalance;

        const expectedBalance =
            walletDocument.totalEarned -
            walletDocument.totalReversed -
            walletDocument.totalWithdrawn;

        if (
            !Number.isSafeInteger(currentBalance) ||
            !Number.isSafeInteger(expectedBalance) ||
            currentBalance !== expectedBalance
        ) {
            throw new Error(
                "Wallet balance invariant violated",
            );
        }

        // ============================================
        // CALCULATE UPDATED BALANCES
        // ============================================

        const availableBalance =
            walletDocument.availableBalance +
            availableCredit;

        const pendingBalance =
            walletDocument.pendingBalance +
            pendingCredit;

        const totalEarned =
            walletDocument.totalEarned +
            commission.teacherAmount;

        if (
            !Number.isSafeInteger(availableBalance) ||
            !Number.isSafeInteger(pendingBalance) ||
            !Number.isSafeInteger(totalEarned)
        ) {
            throw new Error(
                "Wallet balance exceeds supported limits",
            );
        }

        // ============================================
        // CREDIT TEACHER WALLET
        // ============================================

        const updatedWallet =
            await WalletModel.findOneAndUpdate(
                {
                    _id: walletDocument._id,

                    availableBalance:
                        walletDocument.availableBalance,

                    pendingBalance:
                        walletDocument.pendingBalance,

                    reservedBalance:
                        walletDocument.reservedBalance,

                    totalEarned:
                        walletDocument.totalEarned,

                    totalReversed:
                        walletDocument.totalReversed,

                    totalWithdrawn:
                        walletDocument.totalWithdrawn,
                },
                {
                    $set: {
                        availableBalance,
                        pendingBalance,
                        totalEarned,
                    },
                },
                {
                    new: true,
                    runValidators: true,
                    session,
                },
            );

        if (!updatedWallet) {
            throw new Error(
                "Failed to credit teacher wallet",
            );
        }

        // ============================================
        // CREATE WALLET TRANSACTION
        // ============================================

        await WalletTransactionModel.create(
            [
                {
                    walletId: updatedWallet._id,

                    userId: input.teacherId,

                    type:
                        WalletTransactionType.EARNING_CREDIT,

                    amount:
                        commission.teacherAmount,

                    availableBalanceChange:
                        availableCredit,

                    pendingBalanceChange:
                        pendingCredit,

                    reservedBalanceChange: 0,

                    availableBalanceAfter:
                        updatedWallet.availableBalance,

                    pendingBalanceAfter:
                        updatedWallet.pendingBalance,

                    reservedBalanceAfter:
                        updatedWallet.reservedBalance,

                    referenceId:
                        earningDocument._id,

                    idempotencyKey:
                        `earning-credit:${input.paymentId}`,

                    description:
                        input.sourceType === "course"
                            ? "Course purchase earnings"
                            : "Live class purchase earnings",

                    currency: "INR",
                },
            ],
            { session },
        );
    }
}