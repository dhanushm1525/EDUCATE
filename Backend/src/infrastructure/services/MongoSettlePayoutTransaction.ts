import mongoose, { ClientSession } from "mongoose";

import { ISettlePayoutTransaction } from "../../application/interfaces/services/ISettlePayoutTransaction";
import { SettlePayoutTransactionInput } from "../../application/dtos/finance/PayoutTransactionInputDTO";
import { PayoutTransactionResult } from "../../application/dtos/finance/PayoutTransactionResultDTO";
import { IMongoPayoutWalletService } from "./IMongoPayoutWalletService";
import { MongoPayoutTransactionHelper } from "./MongoPayoutTransactionHelper";
import { PayoutRequestModel, PayoutRequestDocument } from "../database/models/PayoutRequestModel";
import { PayoutPolicy } from "../../domain/policies/PayoutPolicy";
import { WalletPayoutPolicy } from "../../domain/policies/WalletPayoutPolicy";
import { PayoutStatus } from "../../shared/enums/PayoutStatus";
import { WalletTransactionType } from "../../shared/enums/WalletTransactionType";
import { AppError } from "../../shared/errors/AppError";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

const MONGO_DUPLICATE_KEY_ERROR = 11000;

export class MongoSettlePayoutTransaction implements ISettlePayoutTransaction {
    constructor(private readonly _payoutWalletService: IMongoPayoutWalletService) { }

    async execute(input: SettlePayoutTransactionInput): Promise<PayoutTransactionResult> {
        MongoPayoutTransactionHelper.validateIdentifiers(input.payoutId, input.adminId);
        const settlementReference = PayoutPolicy.validateSettlementReference(input.settlementReference);

        const session = await mongoose.startSession();

        try {
            const result = await session.withTransaction(async () => {
                const payout = await MongoPayoutTransactionHelper.getPayout(input.payoutId, session);
                const wallet = await MongoPayoutTransactionHelper.getWallet(payout, session);

                await MongoPayoutTransactionHelper.validateReservation(payout, session);

                if (payout.status === PayoutStatus.PAID) {
                    return this.handleAlreadySettledPayout(payout, wallet, settlementReference, session);
                }

                this.ensurePayoutApproved(payout);
                await this.assertSettlementReferenceUnique(payout, settlementReference, session);

                const changes = WalletPayoutPolicy.settle(wallet, payout.amount);
                const updatedPayout = await this.markPayoutAsPaid(
                    payout,
                    input.adminId,
                    settlementReference,
                    session,
                );
                const updatedWallet = await this.settleWalletBalance(
                    updatedPayout,
                    wallet,
                    changes,
                    session,
                );

                return MongoPayoutTransactionHelper.toResult(updatedPayout, updatedWallet, false);
            });

            if (!result) {
                throw new Error("Payout settlement transaction returned no result");
            }

            return result;
        } catch (error) {
            await this.handleDuplicateKeyError(error, settlementReference, input.payoutId);
            throw error;
        } finally {
            await session.endSession();
        }
    }

    private async handleAlreadySettledPayout(
        payout: PayoutRequestDocument,
        wallet: Awaited<ReturnType<typeof MongoPayoutTransactionHelper.getWallet>>,
        settlementReference: string,
        session: ClientSession,
    ): Promise<PayoutTransactionResult> {
        if (payout.settlementReference !== settlementReference) {
            throw new AppError(
                "Payout has already been settled with a different reference",
                HttpStatusCode.CONFLICT,
            );
        }

        await MongoPayoutTransactionHelper.validateCompletedMutation(
            payout,
            WalletTransactionType.PAYOUT_SETTLEMENT,
            session,
        );

        return MongoPayoutTransactionHelper.toResult(payout, wallet, true);
    }

    private ensurePayoutApproved(payout: PayoutRequestDocument): void {
        PayoutPolicy.validateSettlement(payout.status);

        if (!payout.reviewedBy || !payout.reviewedAt) {
            throw new Error("Payout approval information is missing");
        }
    }

    private async assertSettlementReferenceUnique(
        payout: PayoutRequestDocument,
        settlementReference: string,
        session: ClientSession,
    ): Promise<void> {
        const existingSettlement = await PayoutRequestModel.findOne({
            settlementReference,
            _id: { $ne: payout._id },
        }).session(session);

        if (existingSettlement) {
            throw new AppError(
                "Settlement reference has already been used",
                HttpStatusCode.CONFLICT,
            );
        }
    }

    private async markPayoutAsPaid(
        payout: PayoutRequestDocument,
        adminId: string,
        settlementReference: string,
        session: ClientSession,
    ): Promise<PayoutRequestDocument> {
        const updatedPayout = await PayoutRequestModel.findOneAndUpdate(
            {
                _id: payout._id,
                status: PayoutStatus.APPROVED,
            },
            {
                $set: {
                    status: PayoutStatus.PAID,
                    settlementReference,
                    settledBy: adminId,
                    settledAt: new Date(),
                },
            },
            {
                new: true,
                runValidators: true,
                session,
            },
        );

        if (!updatedPayout) {
            throw new AppError("Payout status has changed", HttpStatusCode.CONFLICT);
        }

        return updatedPayout;
    }

    private async settleWalletBalance(
        payout: PayoutRequestDocument,
        wallet: Awaited<ReturnType<typeof MongoPayoutTransactionHelper.getWallet>>,
        changes: ReturnType<typeof WalletPayoutPolicy.settle>,
        session: ClientSession,
    ) {
        const payoutId = payout._id.toString();

        return this._payoutWalletService.execute(
            {
                wallet,
                changes,
                payoutId,
                amount: payout.amount,
                type: WalletTransactionType.PAYOUT_SETTLEMENT,
                idempotencyKey: `payout_settlement:${payoutId}`,
                description: "Withdrawal successfully settled",
            },
            session,
        );
    }

    private async handleDuplicateKeyError(
        error: unknown,
        settlementReference: string,
        payoutId: string,
    ): Promise<void> {
        const isDuplicateKey =
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === MONGO_DUPLICATE_KEY_ERROR;

        if (!isDuplicateKey) {
            return;
        }

        const existingSettlement = await PayoutRequestModel.findOne({
            settlementReference,
            _id: { $ne: payoutId },
        });

        if (existingSettlement) {
            throw new AppError(
                "Settlement reference has already been used",
                HttpStatusCode.CONFLICT,
            );
        }
    }
}