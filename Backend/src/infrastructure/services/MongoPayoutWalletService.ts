import { ClientSession } from "mongoose";

import {
    IMongoPayoutWalletService,
    PayoutWalletMutationInput,
} from "./IMongoPayoutWalletService";

import {
    WalletDocument,
    WalletModel,
} from "../database/models/WalletModel";

import { WalletTransactionModel } from "../database/models/WalletTransactionModel";

import { WalletPolicy } from "../../domain/policies/WalletPolicy";

import { PayoutPolicy } from "../../domain/policies/PayoutPolicy";

import { WalletTransactionType } from "../../shared/enums/WalletTransactionType";

import { WalletPayoutPolicy } from "../../domain/policies/WalletPayoutPolicy";

export class MongoPayoutWalletService
    implements IMongoPayoutWalletService {

    async execute(
        input: PayoutWalletMutationInput,
        session: ClientSession,
    ): Promise<WalletDocument> {

        const {
            wallet,
            changes,
            payoutId,
            amount,
            type,
            idempotencyKey,
            description,
        } = input;

        // ============================================
        // VALIDATE ACTIVE TRANSACTION
        // ============================================

        if (!session.inTransaction()) {
            throw new Error(
                "An active database transaction is required",
            );
        }

        // ============================================
        // VALIDATE CURRENT WALLET
        // ============================================

        WalletPolicy.validate(wallet);

        PayoutPolicy.validateAmount(amount);

        // ============================================
        // VALIDATE EXPECTED BALANCE CHANGES
        // ============================================

        let expectedChanges;

        switch (type) {

            case WalletTransactionType.PAYOUT_RESERVATION:

                expectedChanges =
                    WalletPayoutPolicy.reserve(
                        wallet,
                        amount,
                    );

                break;

            case WalletTransactionType.PAYOUT_RELEASE:

                expectedChanges =
                    WalletPayoutPolicy.release(
                        wallet,
                        amount,
                    );

                break;

            case WalletTransactionType.PAYOUT_SETTLEMENT:

                expectedChanges =
                    WalletPayoutPolicy.settle(
                        wallet,
                        amount,
                    );

                break;

            default:

                throw new Error(
                    "Unsupported payout wallet transaction",
                );
        }

        if (
            changes.availableBalance !==
            expectedChanges.availableBalance ||

            changes.pendingBalance !==
            expectedChanges.pendingBalance ||

            changes.reservedBalance !==
            expectedChanges.reservedBalance ||

            changes.totalWithdrawn !==
            expectedChanges.totalWithdrawn ||

            changes.availableBalanceChange !==
            expectedChanges.availableBalanceChange ||

            changes.pendingBalanceChange !==
            expectedChanges.pendingBalanceChange ||

            changes.reservedBalanceChange !==
            expectedChanges.reservedBalanceChange
        ) {
            throw new Error(
                "Invalid payout wallet balance changes",
            );
        }

        // ============================================
        // ATOMIC WALLET UPDATE
        // ============================================

        const updatedWallet =
            await WalletModel.findOneAndUpdate(
                {
                    _id: wallet._id,

                    userId: wallet.userId,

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
                },
                {
                    $set: {

                        availableBalance:
                            changes.availableBalance,

                        pendingBalance:
                            changes.pendingBalance,

                        reservedBalance:
                            changes.reservedBalance,

                        totalWithdrawn:
                            changes.totalWithdrawn,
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
                "Failed to update payout wallet balance",
            );
        }

        WalletPolicy.validate(updatedWallet);

        // ============================================
        // CREATE WALLET LEDGER ENTRY
        // ============================================

        await WalletTransactionModel.create(
            [
                {
                    walletId:
                        updatedWallet._id,

                    userId:
                        updatedWallet.userId,

                    type,

                    amount,

                    availableBalanceChange:
                        changes.availableBalanceChange,

                    pendingBalanceChange:
                        changes.pendingBalanceChange,

                    reservedBalanceChange:
                        changes.reservedBalanceChange,

                    availableBalanceAfter:
                        updatedWallet.availableBalance,

                    pendingBalanceAfter:
                        updatedWallet.pendingBalance,

                    reservedBalanceAfter:
                        updatedWallet.reservedBalance,

                    referenceId: payoutId,

                    idempotencyKey,

                    description,

                    currency: "INR",
                },
            ],
            { session },
        );

        return updatedWallet;
    }
}