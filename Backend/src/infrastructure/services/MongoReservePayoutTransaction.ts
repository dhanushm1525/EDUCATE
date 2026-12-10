import mongoose, { ClientSession } from "mongoose";

import { IReservePayoutTransaction } from "../../application/interfaces/services/IReservePayoutTransaction";

import { ReservePayoutTransactionInput } from "../../application/dtos/finance/PayoutTransactionInputDTO";

import { PayoutTransactionResult } from "../../application/dtos/finance/PayoutTransactionResultDTO";

import { IMongoPayoutWalletService } from "./IMongoPayoutWalletService";

import { PayoutPolicy } from "../../domain/policies/PayoutPolicy";

import { WalletPolicy } from "../../domain/policies/WalletPolicy";

import { WalletPayoutPolicy } from "../../domain/policies/WalletPayoutPolicy";

import { WalletModel } from "../database/models/WalletModel";

import { PayoutRequestModel } from "../database/models/PayoutRequestModel";

import { WalletTransactionModel } from "../database/models/WalletTransactionModel";

import { PayoutRequestPersistenceMapper } from "../mappers/PayoutRequestPersistenceMapper";

import { WalletPersistenceMapper } from "../mappers/WalletPersistenceMapper";

import { PayoutStatus } from "../../shared/enums/PayoutStatus";

import { WalletTransactionType } from "../../shared/enums/WalletTransactionType";

import { AppError } from "../../shared/errors/AppError";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoReservePayoutTransaction
    implements IReservePayoutTransaction {

    constructor(
        private readonly _payoutWalletService:
            IMongoPayoutWalletService,
    ) { }

    async execute(
        input: ReservePayoutTransactionInput,
    ): Promise<PayoutTransactionResult> {

        // ============================================
        // VALIDATE INPUT
        // ============================================

        PayoutPolicy.validateAmount(
            input.amount,
        );

        PayoutPolicy.validateRequestId(
            input.requestId,
        );

        if (
            !/^[a-fA-F0-9]{24}$/.test(
                input.teacherId,
            )
        ) {
            throw new AppError(
                "Invalid teacher ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const normalizedTeacherId =
            input.teacherId.toLowerCase();

        const normalizedRequestId =
            input.requestId.toLowerCase();

        const idempotencyKey =
            `payout-reservation:${normalizedTeacherId}:${normalizedRequestId}`;

        const normalizedInput = {
            ...input,
            teacherId: normalizedTeacherId,
            requestId: normalizedRequestId,
        };

        // ============================================
        // START DATABASE SESSION
        // ============================================

        const session =
            await mongoose.startSession();

        try {

            const result =
                await session.withTransaction(
                    async () => {

                        // ====================================
                        // CHECK EXISTING RESERVATION
                        // ====================================

                        const existingResult =
                            await this._findExistingReservation(
                                normalizedInput,
                                idempotencyKey,
                                session,
                            );

                        if (existingResult) {
                            return existingResult;
                        }

                        // ====================================
                        // FIND TEACHER WALLET
                        // ====================================

                        const wallet =
                            await WalletModel.findOne({
                                userId:
                                    normalizedInput.teacherId,
                            }).session(session);

                        if (!wallet) {
                            throw new AppError(
                                "Insufficient available wallet balance",
                                HttpStatusCode.BAD_REQUEST,
                            );
                        }

                        // ====================================
                        // CALCULATE BALANCE CHANGES
                        // ====================================

                        const changes =
                            WalletPayoutPolicy.reserve(
                                wallet,
                                normalizedInput.amount,
                            );

                        // ====================================
                        // CREATE PENDING PAYOUT
                        // ====================================

                        const [payout] =
                            await PayoutRequestModel.create(
                                [
                                    {
                                        teacherId:
                                            normalizedInput.teacherId,

                                        walletId:
                                            wallet._id,

                                        amount:
                                            normalizedInput.amount,

                                        currency: "INR",

                                        status:
                                            PayoutStatus.PENDING,
                                    },
                                ],
                                { session },
                            );

                        // ====================================
                        // RESERVE WALLET BALANCE
                        // ====================================

                        const updatedWallet =
                            await this._payoutWalletService
                                .execute(
                                    {
                                        wallet,

                                        changes,

                                        payoutId:
                                            payout._id.toString(),

                                        amount:
                                            normalizedInput.amount,

                                        type:
                                            WalletTransactionType.PAYOUT_RESERVATION,

                                        idempotencyKey,

                                        description:
                                            "Withdrawal amount reserved",
                                    },
                                    session,
                                );

                        // ====================================
                        // RETURN RESULT
                        // ====================================

                        return {
                            payout:
                                PayoutRequestPersistenceMapper
                                    .toDomain(payout),

                            wallet:
                                WalletPersistenceMapper
                                    .toDomain(updatedWallet),

                            alreadyCompleted: false,
                        };
                    },
                );

            if (!result) {
                throw new Error(
                    "Payout reservation transaction returned no result",
                );
            }

            return result;

        } catch (error) {

            // ============================================
            // HANDLE CONCURRENT DUPLICATE REQUEST
            // ============================================

            if (this._isDuplicateKeyError(error)) {

                const existingResult =
                    await session.withTransaction(
                        async () =>
                            this._findExistingReservation(
                                normalizedInput,
                                idempotencyKey,
                                session,
                            ),
                    );

                if (existingResult) {
                    return existingResult;
                }
            }

            throw error;

        } finally {

            await session.endSession();
        }
    }

    // ============================================
    // FIND EXISTING IDEMPOTENT RESERVATION
    // ============================================

    private async _findExistingReservation(
        input: ReservePayoutTransactionInput,
        idempotencyKey: string,
        session: ClientSession,
    ): Promise<PayoutTransactionResult | null> {

        const existingTransaction =
            await WalletTransactionModel.findOne({
                idempotencyKey,
            }).session(session);

        if (!existingTransaction) {
            return null;
        }

        // ============================================
        // VALIDATE EXISTING TRANSACTION
        // ============================================

        if (
            existingTransaction.type !==
            WalletTransactionType.PAYOUT_RESERVATION ||

            existingTransaction.userId.toString() !==
            input.teacherId ||

            existingTransaction.currency !== "INR"
        ) {
            throw new Error(
                "Invalid existing payout reservation",
            );
        }

        if (
            existingTransaction.amount !==
            input.amount
        ) {
            throw new AppError(
                "Request ID has already been used with a different withdrawal amount",
                HttpStatusCode.CONFLICT,
            );
        }

        if (
            existingTransaction.availableBalanceChange !==
            -input.amount ||

            existingTransaction.pendingBalanceChange !==
            0 ||

            existingTransaction.reservedBalanceChange !==
            input.amount
        ) {
            throw new Error(
                "Existing payout reservation has inconsistent balance changes",
            );
        }

        // ============================================
        // FIND ORIGINAL PAYOUT
        // ============================================

        const payout =
            await PayoutRequestModel.findById(
                existingTransaction.referenceId,
            ).session(session);

        if (
            !payout ||

            payout.teacherId.toString() !==
            input.teacherId ||

            payout.walletId.toString() !==
            existingTransaction.walletId.toString() ||

            payout.amount !== input.amount ||

            payout.currency !== "INR"
        ) {
            throw new Error(
                "Existing payout reservation has inconsistent payout data",
            );
        }

        // ============================================
        // FIND CURRENT WALLET
        // ============================================

        const wallet =
            await WalletModel.findOne({
                _id: payout.walletId,

                userId: input.teacherId,
            }).session(session);

        if (!wallet) {
            throw new Error(
                "Wallet not found for existing payout",
            );
        }

        WalletPolicy.validate(wallet);

        return {
            payout:
                PayoutRequestPersistenceMapper
                    .toDomain(payout),

            wallet:
                WalletPersistenceMapper
                    .toDomain(wallet),

            alreadyCompleted: true,
        };
    }

    // ============================================
    // DUPLICATE KEY ERROR DETECTION
    // ============================================

    private _isDuplicateKeyError(
        error: unknown,
    ): boolean {

        return (
            typeof error === "object" &&

            error !== null &&

            "code" in error &&

            error.code === 11000
        );
    }
}