import { ClientSession } from "mongoose";

import {
    PayoutRequestDocument,
    PayoutRequestModel,
} from "../database/models/PayoutRequestModel";

import {
    WalletDocument,
    WalletModel,
} from "../database/models/WalletModel";

import { WalletTransactionModel } from "../database/models/WalletTransactionModel";

import { PayoutRequestPersistenceMapper } from "../mappers/PayoutRequestPersistenceMapper";

import { WalletPersistenceMapper } from "../mappers/WalletPersistenceMapper";

import { PayoutTransactionResult } from "../../application/dtos/finance/PayoutTransactionResultDTO";

import { WalletPolicy } from "../../domain/policies/WalletPolicy";

import { PayoutPolicy } from "../../domain/policies/PayoutPolicy";

import { WalletTransactionType } from "../../shared/enums/WalletTransactionType";

import { AppError } from "../../shared/errors/AppError";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoPayoutTransactionHelper {

    static validateIdentifiers(
        payoutId: string,
        adminId: string,
    ): void {

        const mongoIdPattern = /^[a-fA-F0-9]{24}$/;

        if (
            typeof payoutId !== "string" ||
            !mongoIdPattern.test(payoutId) ||

            typeof adminId !== "string" ||
            !mongoIdPattern.test(adminId)
        ) {
            throw new AppError(
                "Invalid payout or admin ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    static async getPayout(
        payoutId: string,
        session: ClientSession,
    ): Promise<PayoutRequestDocument> {

        const payout =
            await PayoutRequestModel.findById(
                payoutId,
            ).session(session);

        if (!payout) {
            throw new AppError(
                "Payout request not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        PayoutPolicy.validateAmount(payout.amount);

        if (payout.currency !== "INR") {
            throw new Error(
                "Invalid payout currency",
            );
        }

        return payout;
    }

    static async getWallet(
        payout: PayoutRequestDocument,
        session: ClientSession,
    ): Promise<WalletDocument> {

        const wallet =
            await WalletModel.findOne({
                _id: payout.walletId,
                userId: payout.teacherId,
            }).session(session);

        if (!wallet) {
            throw new Error(
                "Wallet not found for payout request",
            );
        }

        WalletPolicy.validate(wallet);

        return wallet;
    }

    static async validateReservation(
        payout: PayoutRequestDocument,
        session: ClientSession,
    ): Promise<void> {

        const reservations =
            await WalletTransactionModel.find({
                referenceId: payout._id,
                type: WalletTransactionType.PAYOUT_RESERVATION,
            }).limit(2).session(session);

        if (reservations.length !== 1) {
            throw new Error(
                "Invalid payout reservation history",
            );
        }

        const reservation = reservations[0];

        if (
            reservation.walletId.toString() !==
            payout.walletId.toString() ||

            reservation.userId.toString() !==
            payout.teacherId.toString() ||

            reservation.amount !== payout.amount ||

            reservation.currency !== "INR" ||

            reservation.availableBalanceChange !==
            -payout.amount ||

            reservation.pendingBalanceChange !== 0 ||

            reservation.reservedBalanceChange !==
            payout.amount
        ) {
            throw new Error(
                "Inconsistent payout reservation",
            );
        }
    }

    static async validateCompletedMutation(
        payout: PayoutRequestDocument,
        type:
            WalletTransactionType.PAYOUT_RELEASE |
            WalletTransactionType.PAYOUT_SETTLEMENT,
        session: ClientSession,
    ): Promise<void> {

        const idempotencyKey =
            `${type}:${payout._id.toString()}`;

        const transaction =
            await WalletTransactionModel.findOne({
                idempotencyKey,
            }).session(session);

        const expectedAvailableChange =
            type === WalletTransactionType.PAYOUT_RELEASE
                ? payout.amount
                : 0;

        if (
            !transaction ||

            transaction.type !== type ||

            transaction.referenceId.toString() !==
            payout._id.toString() ||

            transaction.walletId.toString() !==
            payout.walletId.toString() ||

            transaction.userId.toString() !==
            payout.teacherId.toString() ||

            transaction.amount !== payout.amount ||

            transaction.currency !== "INR" ||

            transaction.availableBalanceChange !==
            expectedAvailableChange ||

            transaction.pendingBalanceChange !== 0 ||

            transaction.reservedBalanceChange !==
            -payout.amount
        ) {
            throw new Error(
                "Inconsistent completed payout transaction",
            );
        }
    }

    static toResult(
        payout: PayoutRequestDocument,
        wallet: WalletDocument,
        alreadyCompleted: boolean,
    ): PayoutTransactionResult {

        return {
            payout:
                PayoutRequestPersistenceMapper
                    .toDomain(payout),

            wallet:
                WalletPersistenceMapper
                    .toDomain(wallet),

            alreadyCompleted,
        };
    }
}