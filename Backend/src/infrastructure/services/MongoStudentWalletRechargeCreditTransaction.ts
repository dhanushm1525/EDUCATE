import mongoose, { ClientSession } from "mongoose";

import {
    IStudentWalletRechargeCreditTransaction,
    StudentWalletRechargeCreditInput,
    StudentWalletRechargeCreditResult,
} from "../../application/interfaces/services/IStudentWalletRechargeCreditTransaction";

import { IStudentWalletMutationTransaction } from "../../application/interfaces/services/IStudentWalletMutationTransaction";

import { StudentWalletRecharge } from "../../domain/entities/StudentWalletRecharge";

import { StudentWalletRechargePolicy } from "../../domain/policies/StudentWalletRechargePolicy";

import { StudentWalletPolicy } from "../../domain/policies/StudentWalletPolicy";

import { StudentWalletRechargeModel } from "../database/models/StudentWalletRechargeModel";

import { StudentWalletModel } from "../database/models/StudentWalletModel";

import { StudentWalletTransactionModel } from "../database/models/StudentWalletTransactionModel";

import { PaymentModel } from "../database/models/PaymentModel";

import { LiveSessionCheckoutIntentModel } from "../database/models/LiveSessionCheckoutIntentModel";

import { StudentWalletRechargePersistenceMapper } from "../mappers/StudentWalletRechargePersistenceMapper";

import { StudentWalletPersistenceMapper } from "../mappers/StudentWalletPersistenceMapper";

import { StudentWalletTransactionPersistenceMapper } from "../mappers/StudentWalletTransactionPersistenceMapper";

import { StudentWalletRechargeStatus } from "../../shared/enums/StudentWalletRechargeStatus";

import { StudentWalletTransactionType } from "../../shared/enums/StudentWalletTransactionType";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

import { AppError } from "../../shared/errors/AppError";

export class MongoStudentWalletRechargeCreditTransaction
    implements IStudentWalletRechargeCreditTransaction {
    constructor(
        private readonly _walletMutationTransaction: IStudentWalletMutationTransaction<ClientSession>,
    ) { }

    // ============================================
    // EXECUTE RECHARGE CREDIT TRANSACTION
    // ============================================

    async execute(
        input: StudentWalletRechargeCreditInput,
    ): Promise<StudentWalletRechargeCreditResult> {
        this.validateId(input.rechargeId);

        this.validateId(input.userId);

        // Retry the complete transaction once if a
        // concurrent operation causes a duplicate-key error.

        const maximumAttempts = 2;

        for (
            let attempt = 1;
            attempt <= maximumAttempts;
            attempt++
        ) {
            const session = await mongoose.startSession();

            try {
                const result = await session.withTransaction(
                    async () => {
                        return this.completeRecharge(
                            input,

                            session,
                        );
                    },
                    {
                        readConcern: {
                            level: "snapshot",
                        },

                        writeConcern: {
                            w: "majority",
                        },
                    },
                );

                if (!result) {
                    throw new Error(
                        "Student wallet recharge transaction did not complete",
                    );
                }

                return result;
            } catch (error: unknown) {
                if (this.isDuplicateKeyError(error)) {
                    if (attempt < maximumAttempts) {
                        continue;
                    }

                    throw new AppError(
                        "Conflicting financial transaction. Please retry verification.",
                        HttpStatusCode.CONFLICT,
                    );
                }

                throw error;
            } finally {
                await session.endSession();
            }
        }

        throw new Error(
            "Student wallet recharge transaction failed",
        );
    }

    // ============================================
    // COMPLETE RECHARGE
    // ============================================

    private async completeRecharge(
        input: StudentWalletRechargeCreditInput,

        session: ClientSession,
    ): Promise<StudentWalletRechargeCreditResult> {
        // ============================================
        // FIND EXISTING RECHARGE
        // ============================================

        const rechargeDocument =
            await StudentWalletRechargeModel.findById(
                input.rechargeId,
            )
                .session(session)
                .exec();

        if (!rechargeDocument) {
            throw new AppError(
                "Wallet recharge not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        const recharge =
            StudentWalletRechargePersistenceMapper.toDomain(
                rechargeDocument,
            );

        // ============================================
        // VALIDATE OWNERSHIP
        // ============================================

        if (
            recharge.userId !==
            input.userId.toLowerCase()
        ) {
            throw new AppError(
                "Wallet recharge not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        const rechargeId =
            rechargeDocument._id.toString();

        // ============================================
        // VALIDATE RECHARGE RECEIPT
        // ============================================

        if (
            recharge.receipt !== `sw_${rechargeId}`
        ) {
            throw new Error(
                "Invalid student wallet recharge receipt",
            );
        }

        // ============================================
        // VALIDATE PAYMENT EVIDENCE
        // ============================================

        StudentWalletRechargePolicy.validatePayment(
            recharge,

            input.payment,
        );

        // ============================================
        // VALIDATE CROSS-MODULE PAYMENT REFERENCES
        // ============================================

        await this.validatePaymentReferences(
            input,

            session,
        );

        // ============================================
        // HANDLE ALREADY CREDITED RECHARGE
        // ============================================

        if (
            recharge.status ===
            StudentWalletRechargeStatus.CREDITED
        ) {
            return this.getCompletedRecharge(
                recharge,

                input,

                session,
            );
        }

        // ============================================
        // VALIDATE ELIGIBLE RECHARGE STATUS
        // ============================================

        if (
            recharge.status !==
            StudentWalletRechargeStatus.ORDER_CREATED &&
            recharge.status !==
            StudentWalletRechargeStatus.RECONCILIATION_REQUIRED
        ) {
            throw new AppError(
                "Recharge is not eligible for credit",
                HttpStatusCode.CONFLICT,
            );
        }

        if (
            !recharge.razorpayOrderId ||
            !recharge.orderCreatedAt ||
            recharge.walletTransactionId ||
            recharge.creditedAt
        ) {
            throw new Error(
                "Invalid recharge financial state",
            );
        }

        // ============================================
        // CHECK FOR EXISTING LEDGER ENTRY
        // ============================================

        const idempotencyKey =
            `${StudentWalletTransactionType.RECHARGE}:${rechargeId}`;

        const existingTransaction =
            await StudentWalletTransactionModel.findOne({
                idempotencyKey,
            })
                .session(session)
                .exec();

        if (existingTransaction) {
            throw new Error(
                "Recharge ledger entry exists without a credited recharge",
            );
        }

        // ============================================
        // CREDIT STUDENT WALLET
        // ============================================

        const mutationResult =
            await this._walletMutationTransaction.execute(
                {
                    userId: recharge.userId,

                    type: StudentWalletTransactionType.RECHARGE,

                    amount: recharge.amount,

                    referenceId: rechargeId,

                    description: "Student wallet recharge",
                },

                session,
            );

        // ============================================
        // VALIDATE MUTATION RESULT
        // ============================================

        if (
            mutationResult.alreadyApplied ||
            !mutationResult.transaction.transactionId
        ) {
            throw new Error(
                "Unexpected student wallet recharge mutation result",
            );
        }

        // ============================================
        // MARK RECHARGE AS CREDITED
        // ============================================

        const creditedAt = new Date();

        const updatedRecharge =
            await StudentWalletRechargeModel.findOneAndUpdate(
                {
                    _id: rechargeDocument._id,

                    userId: recharge.userId,

                    amount: recharge.amount,

                    currency: "INR",

                    status: {
                        $in: [
                            StudentWalletRechargeStatus.ORDER_CREATED,

                            StudentWalletRechargeStatus.RECONCILIATION_REQUIRED,
                        ],
                    },

                    razorpayOrderId: input.payment.orderId,

                    $or: [
                        {
                            razorpayPaymentId: {
                                $exists: false,
                            },
                        },
                        {
                            razorpayPaymentId: input.payment.id,
                        },
                    ],

                    walletTransactionId: {
                        $exists: false,
                    },

                    creditedAt: {
                        $exists: false,
                    },
                },
                {
                    $set: {
                        status:
                            StudentWalletRechargeStatus.CREDITED,

                        razorpayPaymentId: input.payment.id,

                        walletTransactionId:
                            mutationResult.transaction.transactionId,

                        creditedAt,
                    },

                    $unset: {
                        failureReason: 1,
                    },
                },
                {
                    returnDocument: "after",

                    runValidators: true,

                    session,
                },
            ).exec();

        if (!updatedRecharge) {
            throw new AppError(
                "Recharge changed during payment verification",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // RETURN TRANSACTION RESULT
        // ============================================

        return {
            recharge:
                StudentWalletRechargePersistenceMapper.toDomain(
                    updatedRecharge,
                ),

            wallet: mutationResult.wallet,

            transaction: mutationResult.transaction,

            alreadyCredited: false,
        };
    }

    // ============================================
    // GET ALREADY COMPLETED RECHARGE
    // ============================================

    private async getCompletedRecharge(
        recharge: StudentWalletRecharge,

        input: StudentWalletRechargeCreditInput,

        session: ClientSession,
    ): Promise<StudentWalletRechargeCreditResult> {
        // ============================================
        // VALIDATE COMPLETED RECHARGE REFERENCES
        // ============================================

        if (
            !recharge.rechargeId ||
            !recharge.walletTransactionId ||
            !recharge.creditedAt ||
            recharge.razorpayPaymentId !== input.payment.id
        ) {
            throw new Error(
                "Credited recharge has invalid financial references",
            );
        }

        // ============================================
        // FIND EXISTING LEDGER ENTRY
        // ============================================

        const transactionDocument =
            await StudentWalletTransactionModel.findById(
                recharge.walletTransactionId,
            )
                .session(session)
                .exec();

        if (!transactionDocument) {
            throw new Error(
                "Credited recharge has no corresponding ledger entry",
            );
        }

        const transaction =
            StudentWalletTransactionPersistenceMapper.toDomain(
                transactionDocument,
            );

        // ============================================
        // VALIDATE LEDGER ENTRY
        // ============================================

        if (
            transaction.userId !== recharge.userId ||
            transaction.type !==
            StudentWalletTransactionType.RECHARGE ||
            transaction.referenceId !== recharge.rechargeId ||
            transaction.idempotencyKey !==
            `${StudentWalletTransactionType.RECHARGE}:${recharge.rechargeId}` ||
            transaction.amount !== recharge.amount ||
            transaction.currency !== recharge.currency ||
            transaction.balanceChange !== recharge.amount ||
            !Number.isSafeInteger(transaction.balanceBefore) ||
            !Number.isSafeInteger(transaction.balanceAfter) ||
            transaction.balanceBefore < 0 ||
            transaction.balanceAfter !==
            transaction.balanceBefore + transaction.amount
        ) {
            throw new Error(
                "Recharge and wallet ledger entry mismatch",
            );
        }

        // ============================================
        // FIND STUDENT WALLET
        // ============================================

        const walletDocument =
            await StudentWalletModel.findOne({
                _id: transaction.walletId,

                userId: recharge.userId,
            })
                .session(session)
                .exec();

        if (!walletDocument) {
            throw new Error(
                "Wallet missing for completed recharge",
            );
        }

        const wallet =
            StudentWalletPersistenceMapper.toDomain(
                walletDocument,
            );

        StudentWalletPolicy.validate(wallet);

        // ============================================
        // RETURN WITHOUT DUPLICATE CREDIT
        // ============================================

        return {
            recharge,

            wallet,

            transaction,

            alreadyCredited: true,
        };
    }

    // ============================================
    // VALIDATE CROSS-MODULE PAYMENT REFERENCES
    // ============================================

    private async validatePaymentReferences(
        input: StudentWalletRechargeCreditInput,

        session: ClientSession,
    ): Promise<void> {
        // Prevent a recharge from using an order or
        // payment associated with an existing purchase.

        const existingPurchasePayment =
            await PaymentModel.exists({
                $or: [
                    {
                        razorpayOrderId: input.payment.orderId,
                    },
                    {
                        razorpayPaymentId: input.payment.id,
                    },
                ],
            })
                .session(session)
                .exec();

        if (existingPurchasePayment) {
            throw new AppError(
                "Payment is associated with another platform purchase",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // CHECK LIVE SESSION CHECKOUT INTENTS
        // ============================================

        const existingCheckoutIntent =
            await LiveSessionCheckoutIntentModel.exists({
                razorpayOrderId: input.payment.orderId,
            })
                .session(session)
                .exec();

        if (existingCheckoutIntent) {
            throw new AppError(
                "Payment order is associated with a live session checkout",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // CHECK OTHER RECHARGE RECORDS
        // ============================================

        const existingRecharge =
            await StudentWalletRechargeModel.exists({
                _id: {
                    $ne: input.rechargeId,
                },

                $or: [
                    {
                        razorpayOrderId: input.payment.orderId,
                    },
                    {
                        razorpayPaymentId: input.payment.id,
                    },
                ],
            })
                .session(session)
                .exec();

        if (existingRecharge) {
            throw new AppError(
                "Payment is already associated with another recharge",
                HttpStatusCode.CONFLICT,
            );
        }
    }

    // ============================================
    // VALIDATE MONGODB OBJECT ID
    // ============================================

    private validateId(id: string): void {
        if (
            typeof id !== "string" ||
            !/^[a-f\d]{24}$/i.test(id)
        ) {
            throw new AppError(
                "Invalid recharge or user ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    // ============================================
    // IDENTIFY DUPLICATE KEY ERROR
    // ============================================

    private isDuplicateKeyError(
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