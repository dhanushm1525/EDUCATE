import mongoose from "mongoose";

import { IRejectPayoutTransaction } from "../../application/interfaces/services/IRejectPayoutTransaction";

import { RejectPayoutTransactionInput } from "../../application/dtos/finance/PayoutTransactionInputDTO";

import { PayoutTransactionResult } from "../../application/dtos/finance/PayoutTransactionResultDTO";

import { IMongoPayoutWalletService } from "./IMongoPayoutWalletService";

import { MongoPayoutTransactionHelper } from "./MongoPayoutTransactionHelper";

import { PayoutRequestModel } from "../database/models/PayoutRequestModel";

import { PayoutPolicy } from "../../domain/policies/PayoutPolicy";

import { WalletPayoutPolicy } from "../../domain/policies/WalletPayoutPolicy";

import { PayoutStatus } from "../../shared/enums/PayoutStatus";

import { WalletTransactionType } from "../../shared/enums/WalletTransactionType";

import { AppError } from "../../shared/errors/AppError";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoRejectPayoutTransaction
    implements IRejectPayoutTransaction {

    constructor(
        private readonly _payoutWalletService:
            IMongoPayoutWalletService,
    ) { }

    async execute(
        input: RejectPayoutTransactionInput,
    ): Promise<PayoutTransactionResult> {

        MongoPayoutTransactionHelper.validateIdentifiers(
            input.payoutId,
            input.adminId,
        );

        const rejectionReason =
            PayoutPolicy.validateRejectionReason(
                input.rejectionReason,
            );

        const session =
            await mongoose.startSession();

        try {

            const result =
                await session.withTransaction(
                    async () => {

                        // ====================================
                        // FIND PAYOUT AND WALLET
                        // ====================================

                        const payout =
                            await MongoPayoutTransactionHelper
                                .getPayout(
                                    input.payoutId,
                                    session,
                                );

                        const wallet =
                            await MongoPayoutTransactionHelper
                                .getWallet(
                                    payout,
                                    session,
                                );

                        await MongoPayoutTransactionHelper
                            .validateReservation(
                                payout,
                                session,
                            );

                        // ====================================
                        // HANDLE REPEATED REJECTION
                        // ====================================

                        if (
                            payout.status ===
                            PayoutStatus.REJECTED
                        ) {

                            if (
                                payout.rejectionReason !==
                                rejectionReason
                            ) {
                                throw new AppError(
                                    "Payout has already been rejected with a different reason",
                                    HttpStatusCode.CONFLICT,
                                );
                            }

                            await MongoPayoutTransactionHelper
                                .validateCompletedMutation(
                                    payout,
                                    WalletTransactionType.PAYOUT_RELEASE,
                                    session,
                                );

                            return MongoPayoutTransactionHelper
                                .toResult(
                                    payout,
                                    wallet,
                                    true,
                                );
                        }

                        // ====================================
                        // VALIDATE REJECTION
                        // ====================================

                        PayoutPolicy.validateRejection(
                            payout.status,
                        );

                        // ====================================
                        // CALCULATE WALLET RELEASE
                        // ====================================

                        const changes =
                            WalletPayoutPolicy.release(
                                wallet,
                                payout.amount,
                            );

                        // ====================================
                        // UPDATE PAYOUT STATUS
                        // ====================================

                        const updatedPayout =
                            await PayoutRequestModel
                                .findOneAndUpdate(
                                    {
                                        _id: payout._id,

                                        status:
                                            PayoutStatus.PENDING,
                                    },
                                    {
                                        $set: {

                                            status:
                                                PayoutStatus.REJECTED,

                                            rejectionReason,

                                            reviewedBy:
                                                input.adminId,

                                            reviewedAt:
                                                new Date(),
                                        },
                                    },
                                    {
                                        new: true,
                                        runValidators: true,
                                        session,
                                    },
                                );

                        if (!updatedPayout) {
                            throw new AppError(
                                "Payout status has changed",
                                HttpStatusCode.CONFLICT,
                            );
                        }

                        // ====================================
                        // RELEASE RESERVED BALANCE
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
                                            payout.amount,

                                        type:
                                            WalletTransactionType.PAYOUT_RELEASE,

                                        idempotencyKey:
                                            `payout_release:${payout._id.toString()}`,

                                        description:
                                            "Rejected withdrawal amount released",
                                    },
                                    session,
                                );

                        // ====================================
                        // RETURN RESULT
                        // ====================================

                        return MongoPayoutTransactionHelper
                            .toResult(
                                updatedPayout,
                                updatedWallet,
                                false,
                            );
                    },
                );

            if (!result) {
                throw new Error(
                    "Payout rejection transaction returned no result",
                );
            }

            return result;

        } finally {

            await session.endSession();
        }
    }
}