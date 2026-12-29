import mongoose, { ClientSession, Types } from "mongoose";

import {
    ISubscriptionPurchaseTransaction,
    ConfirmSubscriptionPaymentInput,
    WalletSubscriptionPurchaseInput,
    SubscriptionPurchaseResult,
} from "../../application/interfaces/services/ISubscriptionPurchaseTransaction";

import { IUnifiedWalletPurchaseTransaction } from "../../application/interfaces/services/IUnifiedWalletPurchaseTransaction";

import {
    PaymentStatus,
    SubscriptionPayment,
} from "../../domain/entities/Payment";

import { Subscription } from "../../domain/entities/Subscription";

import { SubscriptionPolicy } from "../../domain/policies/SubscriptionPolicy";

import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";

import { PaymentMethod } from "../../shared/enums/PaymentMethod";

import { StudentWalletTransactionType } from "../../shared/enums/StudentWalletTransactionType";

import {
    PaymentDocument,
    PaymentModel,
} from "../database/models/PaymentModel";

import {
    SubscriptionDocument,
    SubscriptionModel,
} from "../database/models/SubscriptionModel";

import { SubscriptionPlanModel } from "../database/models/SubscriptionPlanModel";

import { PaymentPersistenceMapper } from "../mappers/PaymentPersistenceMapper";

import { AppError } from "../../shared/errors/AppError";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

// ============================================
// SUBSCRIPTION PURCHASE TRANSACTION
// ============================================

export class MongoSubscriptionPurchaseTransaction
    implements ISubscriptionPurchaseTransaction {
    private static readonly MAX_TRANSACTION_ATTEMPTS = 3;

    constructor(
        private readonly _unifiedWalletPurchaseTransaction:
            IUnifiedWalletPurchaseTransaction<ClientSession>,
    ) { }

    // ============================================
    // CONFIRM RAZORPAY SUBSCRIPTION PAYMENT
    // ============================================

    async confirmRazorpay(
        input: ConfirmSubscriptionPaymentInput,
    ): Promise<SubscriptionPurchaseResult> {
        this.validateObjectId(
            input.paymentRecordId,
            "payment ID",
        );

        this.validateObjectId(
            input.userId,
            "user ID",
        );

        return this.withTransaction(async (session) => {
            // ============================================
            // FIND LOCAL PAYMENT
            // ============================================

            const document = await PaymentModel.findById(
                input.paymentRecordId,
            )
                .session(session)
                .exec();

            if (!document) {
                throw new AppError(
                    "Subscription payment not found",
                    HttpStatusCode.NOT_FOUND,
                );
            }

            const payment =
                this.toSubscriptionPayment(document);

            // ============================================
            // VALIDATE PAYMENT OWNERSHIP
            // ============================================

            if (
                payment.userId !== input.userId.toLowerCase()
            ) {
                throw new AppError(
                    "Unauthorized subscription payment",
                    HttpStatusCode.FORBIDDEN,
                );
            }

            // ============================================
            // VALIDATE PAYMENT METHOD
            // ============================================

            if (payment.paymentMethod === PaymentMethod.WALLET) {
                throw new AppError(
                    "Wallet payments cannot be completed through Razorpay",
                    HttpStatusCode.CONFLICT,
                );
            }

            // ============================================
            // VALIDATE CAPTURED PAYMENT DETAILS
            // ============================================

            const capturedPayment = input.capturedPayment;

            if (
                typeof capturedPayment.id !== "string" ||
                !capturedPayment.id.trim() ||
                capturedPayment.order_id !== payment.razorpayOrderId ||
                capturedPayment.amount !== payment.amount ||
                capturedPayment.currency !== payment.currency ||
                capturedPayment.status !== "captured"
            ) {
                throw new AppError(
                    "Captured payment does not match the subscription order",
                    HttpStatusCode.BAD_REQUEST,
                );
            }

            if (
                payment.razorpayPaymentId &&
                payment.razorpayPaymentId !== capturedPayment.id
            ) {
                throw new AppError(
                    "Subscription order is linked to another payment",
                    HttpStatusCode.CONFLICT,
                );
            }

            // ============================================
            // HANDLE ALREADY COMPLETED PAYMENT
            // ============================================

            if (payment.status === PaymentStatus.PAID) {
                if (
                    payment.razorpayPaymentId !== capturedPayment.id
                ) {
                    throw new AppError(
                        "Subscription payment was completed with another payment ID",
                        HttpStatusCode.CONFLICT,
                    );
                }

                return this.getCompletedResult(
                    payment,
                    session,
                );
            }

            // ============================================
            // VALIDATE PAYMENT STATUS
            // ============================================

            // Abandoned payments must never activate
            // or extend an existing subscription.

            if (
                payment.status !== PaymentStatus.CREATED &&
                payment.status !== PaymentStatus.PROCESSING
            ) {
                throw new AppError(
                    "Subscription payment is not eligible for completion",
                    HttpStatusCode.CONFLICT,
                );
            }

            // ============================================
            // ACTIVATE OR RENEW SUBSCRIPTION
            // ============================================

            const now = new Date();

            const subscription =
                await this.activateSubscription(
                    payment,
                    now,
                    session,
                );

            // ============================================
            // MARK PAYMENT AS COMPLETED
            // ============================================

            document.status = PaymentStatus.PAID;

            document.razorpayPaymentId =
                capturedPayment.id;

            document.paidAt = now;

            document.failureReason = undefined;

            await document.save({
                session,
            });

            return {
                payment: this.toSubscriptionPayment(document),

                subscription,

                alreadyCompleted: false,
            };
        });
    }

    // ============================================
    // PURCHASE SUBSCRIPTION WITH WALLET
    // ============================================

    async purchaseWithWallet(
        input: WalletSubscriptionPurchaseInput,
    ): Promise<SubscriptionPurchaseResult> {
        // ============================================
        // VALIDATE INPUT
        // ============================================

        this.validateObjectId(
            input.userId,
            "user ID",
        );

        this.validateObjectId(
            input.planId,
            "subscription plan ID",
        );

        const requestIdPattern =
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

        if (
            typeof input.requestId !== "string" ||
            !requestIdPattern.test(input.requestId)
        ) {
            throw new AppError(
                "Invalid wallet purchase request ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            !SubscriptionPolicy.isValidPrice(
                input.expectedAmount,
            )
        ) {
            throw new AppError(
                "Invalid expected subscription amount",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const userId = input.userId.toLowerCase();

        const planId = input.planId.toLowerCase();

        const requestId = input.requestId.toLowerCase();

        // Stable payment identity across transaction retries.

        const paymentId = new Types.ObjectId();

        return this.withTransaction(async (session) => {
            // ============================================
            // CHECK EXISTING WALLET PURCHASE
            // ============================================

            const existingPayment =
                await PaymentModel.findOne({
                    userId,

                    walletRequestId: requestId,
                })
                    .session(session)
                    .exec();

            if (existingPayment) {
                if (
                    existingPayment.sourceType !==
                    RevenueSourceType.SUBSCRIPTION
                ) {
                    throw new AppError(
                        "Purchase request ID was used for another payment",
                        HttpStatusCode.CONFLICT,
                    );
                }

                const payment =
                    this.toSubscriptionPayment(
                        existingPayment,
                    );

                if (
                    payment.paymentMethod !== PaymentMethod.WALLET ||
                    payment.sourceId !== planId ||
                    payment.amount !== input.expectedAmount ||
                    payment.status !== PaymentStatus.PAID
                ) {
                    throw new AppError(
                        "Purchase request does not match the completed payment",
                        HttpStatusCode.CONFLICT,
                    );
                }

                return this.getCompletedResult(
                    payment,
                    session,
                );
            }

            // ============================================
            // PREVENT UNRESOLVED RAZORPAY CHECKOUT SWITCH
            // ============================================

            const pendingRazorpayPayment =
                await PaymentModel.exists({
                    userId,

                    sourceType:
                        RevenueSourceType.SUBSCRIPTION,

                    paymentMethod:
                        PaymentMethod.RAZORPAY,

                    status: {
                        $in: [
                            PaymentStatus.CREATED,

                            PaymentStatus.PROCESSING,
                        ],
                    },
                })
                    .session(session)
                    .exec();

            if (pendingRazorpayPayment) {
                throw new AppError(
                    "Please resolve or cancel your existing Razorpay subscription checkout before purchasing with wallet",

                    HttpStatusCode.CONFLICT,
                );
            }

            // ============================================
            // FIND ACTIVE SUBSCRIPTION PLAN
            // ============================================

            const plan =
                await SubscriptionPlanModel.findOne({
                    _id: planId,

                    isActive: true,
                })
                    .session(session)
                    .exec();

            if (!plan) {
                throw new AppError(
                    "Subscription plan is unavailable",
                    HttpStatusCode.NOT_FOUND,
                );
            }

            // ============================================
            // VALIDATE SERVER-CALCULATED PRICE
            // ============================================

            if (
                !SubscriptionPolicy.isValidPrice(plan.price) ||
                plan.currency !== "INR"
            ) {
                throw new Error(
                    "Subscription plan pricing is invalid",
                );
            }

            if (plan.price !== input.expectedAmount) {
                throw new AppError(
                    "Subscription price has changed. Please refresh and try again.",
                    HttpStatusCode.CONFLICT,
                );
            }

            // ============================================
            // DEDUCT LEARNER WALLET BALANCE
            // ============================================

            const purchase =
                await this._unifiedWalletPurchaseTransaction.execute(
                    {
                        userId,

                        type:
                            StudentWalletTransactionType.SUBSCRIPTION_PURCHASE,

                        amount: plan.price,

                        referenceId: paymentId.toString(),

                        description:
                            `${plan.name} subscription purchase`,
                    },
                    session,
                );

            // ============================================
            // VALIDATE WALLET LEDGER REFERENCES
            // ============================================

            const studentWalletTransactionId =
                purchase.studentWalletTransaction?.transactionId;

            const teacherWalletTransactionId =
                purchase.teacherWalletTransaction?.transactionId;

            if (
                (
                    purchase.allocation.studentWalletDebit > 0 &&
                    !studentWalletTransactionId
                ) ||
                (
                    purchase.allocation.teacherWalletDebit > 0 &&
                    !teacherWalletTransactionId
                )
            ) {
                throw new Error(
                    "Subscription wallet ledger references are incomplete",
                );
            }

            const now = new Date();

            // ============================================
            // CREATE COMPLETED WALLET PAYMENT
            // ============================================

            const [document] =
                await PaymentModel.create(
                    [
                        {
                            _id: paymentId,

                            userId,

                            sourceType:
                                RevenueSourceType.SUBSCRIPTION,

                            sourceId: planId,

                            subscriptionBillingPeriod:
                                plan.billingPeriod,

                            paymentMethod:
                                PaymentMethod.WALLET,

                            walletRequestId:
                                requestId,

                            studentWalletDebit:
                                purchase.allocation.studentWalletDebit,

                            teacherWalletDebit:
                                purchase.allocation.teacherWalletDebit,

                            studentWalletTransactionId,

                            teacherWalletTransactionId,

                            originalAmount:
                                plan.price,

                            discountAmount: 0,

                            amount:
                                plan.price,

                            currency: "INR",

                            status:
                                PaymentStatus.PAID,

                            paidAt:
                                now,
                        },
                    ],
                    {
                        session,
                    },
                );

            const payment =
                this.toSubscriptionPayment(document);

            // ============================================
            // ACTIVATE OR RENEW SUBSCRIPTION
            // ============================================

            const subscription =
                await this.activateSubscription(
                    payment,
                    now,
                    session,
                );

            return {
                payment,

                subscription,

                alreadyCompleted: false,
            };
        });
    }

    // ============================================
    // SHARED SUBSCRIPTION ACTIVATION
    // ============================================

    private async activateSubscription(
        payment: SubscriptionPayment,

        now: Date,

        session: ClientSession,
    ): Promise<Subscription> {
        if (!session.inTransaction()) {
            throw new Error(
                "Subscription activation requires a database transaction",
            );
        }

        if (!payment.paymentId) {
            throw new Error(
                "Subscription payment record ID is missing",
            );
        }

        // ============================================
        // FIND LEARNER SUBSCRIPTION
        // ============================================

        const existingDocument =
            await SubscriptionModel.findOne({
                userId: payment.userId,
            })
                .session(session)
                .exec();

        const existingSubscription =
            existingDocument
                ? this.toDomain(existingDocument)
                : null;

        // ============================================
        // PREVENT DUPLICATE ACTIVATION
        // ============================================

        if (
            existingSubscription?.lastPaymentId ===
            payment.paymentId
        ) {
            throw new Error(
                "Subscription payment has already been applied",
            );
        }

        // ============================================
        // CALCULATE SUBSCRIPTION PERIOD
        // ============================================

        const period =
            SubscriptionPolicy.calculatePeriod(
                payment.subscriptionBillingPeriod,

                existingSubscription,

                now,
            );

        // ============================================
        // RENEW EXISTING SUBSCRIPTION
        // ============================================

        if (existingDocument) {
            existingDocument.latestPlanId =
                new Types.ObjectId(payment.sourceId);

            existingDocument.startedAt =
                period.startedAt;

            existingDocument.expiresAt =
                period.expiresAt;

            existingDocument.lastPaymentId =
                new Types.ObjectId(payment.paymentId);

            await existingDocument.save({
                session,
            });

            return this.toDomain(
                existingDocument,
            );
        }

        // ============================================
        // CREATE FIRST SUBSCRIPTION
        // ============================================

        const [createdDocument] =
            await SubscriptionModel.create(
                [
                    {
                        userId:
                            payment.userId,

                        latestPlanId:
                            payment.sourceId,

                        startedAt:
                            period.startedAt,

                        expiresAt:
                            period.expiresAt,

                        lastPaymentId:
                            payment.paymentId,
                    },
                ],
                {
                    session,
                },
            );

        return this.toDomain(createdDocument);
    }

    // ============================================
    // RETURN EXISTING COMPLETED PURCHASE
    // ============================================

    private async getCompletedResult(
        payment: SubscriptionPayment,

        session: ClientSession,
    ): Promise<SubscriptionPurchaseResult> {
        const document =
            await SubscriptionModel.findOne({
                userId: payment.userId,
            })
                .session(session)
                .exec();

        if (!document) {
            throw new Error(
                "Completed subscription payment has no subscription record",
            );
        }

        return {
            payment,

            subscription: this.toDomain(document),

            alreadyCompleted: true,
        };
    }

    // ============================================
    // EXECUTE ATOMIC DATABASE TRANSACTION
    // ============================================

    private async withTransaction<T>(
        operation: (
            session: ClientSession,
        ) => Promise<T>,
    ): Promise<T> {
        for (
            let attempt = 1;
            attempt <= MongoSubscriptionPurchaseTransaction.MAX_TRANSACTION_ATTEMPTS;
            attempt++
        ) {
            const session =
                await mongoose.startSession();

            try {
                return await session.withTransaction(
                    async () => operation(session),
                );
            } catch (error: unknown) {
                const canRetry =
                    this.isRetryableDuplicateKey(error) &&
                    attempt <
                    MongoSubscriptionPurchaseTransaction.MAX_TRANSACTION_ATTEMPTS;

                if (!canRetry) {
                    throw error;
                }
            } finally {
                await session.endSession();
            }
        }

        throw new Error(
            "Subscription transaction retry limit exceeded",
        );
    }

    // ============================================
    // HANDLE CONCURRENT UNIQUE INDEX INSERTS
    // ============================================

    private isRetryableDuplicateKey(
        error: unknown,
    ): boolean {
        if (
            typeof error !== "object" ||
            error === null ||
            !("code" in error) ||
            error.code !== 11000 ||
            !("keyPattern" in error)
        ) {
            return false;
        }

        const keyPattern = error.keyPattern;

        if (
            typeof keyPattern !== "object" ||
            keyPattern === null
        ) {
            return false;
        }

        const keys = Object.keys(keyPattern);

        const subscriptionOwnerConflict =
            keys.length === 1 &&
            keys[0] === "userId";

        const walletRequestConflict =
            keys.length === 2 &&
            keys[0] === "userId" &&
            keys[1] === "walletRequestId";

        return (
            subscriptionOwnerConflict ||
            walletRequestConflict
        );
    }

    // ============================================
    // VALIDATE OBJECT ID
    // ============================================

    private validateObjectId(
        value: string,

        field: string,
    ): void {
        if (
            typeof value !== "string" ||
            !/^[a-f\d]{24}$/i.test(value)
        ) {
            throw new AppError(
                `Invalid ${field}`,
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    // ============================================
    // MAP SUBSCRIPTION PAYMENT
    // ============================================

    private toSubscriptionPayment(
        document: PaymentDocument,
    ): SubscriptionPayment {
        const payment =
            PaymentPersistenceMapper.toDomain(document);

        if (
            payment.sourceType !==
            RevenueSourceType.SUBSCRIPTION
        ) {
            throw new AppError(
                "Payment is not a subscription purchase",
                HttpStatusCode.CONFLICT,
            );
        }

        return payment;
    }

    // ============================================
    // MAP SUBSCRIPTION DOCUMENT
    // ============================================

    private toDomain(
        document: SubscriptionDocument,
    ): Subscription {
        return {
            subscriptionId:
                document._id.toString(),

            userId:
                document.userId.toString(),

            latestPlanId:
                document.latestPlanId.toString(),

            startedAt:
                document.startedAt,

            expiresAt:
                document.expiresAt,

            lastPaymentId:
                document.lastPaymentId.toString(),

            createdAt:
                document.createdAt,

            updatedAt:
                document.updatedAt,
        };
    }
}