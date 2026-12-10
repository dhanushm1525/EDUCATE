import mongoose from "mongoose";

import { IApprovePayoutTransaction } from "../../application/interfaces/services/IApprovePayoutTransaction";

import { ApprovePayoutTransactionInput } from "../../application/dtos/finance/PayoutTransactionInputDTO";

import { PayoutTransactionResult } from "../../application/dtos/finance/PayoutTransactionResultDTO";

import { MongoPayoutTransactionHelper } from "./MongoPayoutTransactionHelper";

import { PayoutRequestModel } from "../database/models/PayoutRequestModel";

import { PayoutPolicy } from "../../domain/policies/PayoutPolicy";

import { PayoutStatus } from "../../shared/enums/PayoutStatus";

import { AppError } from "../../shared/errors/AppError";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoApprovePayoutTransaction
    implements IApprovePayoutTransaction {

    async execute(
        input: ApprovePayoutTransactionInput,
    ): Promise<PayoutTransactionResult> {

        MongoPayoutTransactionHelper.validateIdentifiers(
            input.payoutId,
            input.adminId,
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
                        // HANDLE REPEATED APPROVAL
                        // ====================================

                        if (
                            payout.status ===
                            PayoutStatus.APPROVED
                        ) {

                            if (
                                !payout.reviewedBy ||
                                !payout.reviewedAt ||

                                wallet.reservedBalance <
                                payout.amount
                            ) {
                                throw new Error(
                                    "Invalid approved payout state",
                                );
                            }

                            return MongoPayoutTransactionHelper
                                .toResult(
                                    payout,
                                    wallet,
                                    true,
                                );
                        }

                        // ====================================
                        // VALIDATE APPROVAL
                        // ====================================

                        PayoutPolicy.validateApproval(
                            payout.status,
                        );

                        if (
                            wallet.reservedBalance <
                            payout.amount
                        ) {
                            throw new Error(
                                "Insufficient reserved payout balance",
                            );
                        }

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
                                                PayoutStatus.APPROVED,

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
                        // RETURN RESULT
                        // ====================================

                        return MongoPayoutTransactionHelper
                            .toResult(
                                updatedPayout,
                                wallet,
                                false,
                            );
                    },
                );

            if (!result) {
                throw new Error(
                    "Payout approval transaction returned no result",
                );
            }

            return result;

        } finally {

            await session.endSession();
        }
    }
}