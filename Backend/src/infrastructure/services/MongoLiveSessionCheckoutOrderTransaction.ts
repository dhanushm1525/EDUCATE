import mongoose, { ClientSession } from "mongoose";

import {
    PersistLiveSessionCheckoutOrderInput,
    PersistLiveSessionCheckoutOrderResult,
    ILiveSessionCheckoutOrderTransaction,
} from "../../application/interfaces/services/ILiveSessionCheckoutOrderTransaction";

import type { RazorpayOrder } from "../../application/interfaces/services/IPaymentGateway";

import {
    Payment,
    LiveSessionPayment,
    PaymentStatus,
} from "../../domain/entities/Payment";

import { LiveSessionCheckoutIntent } from "../../domain/entities/LiveSessionCheckoutIntent";

import { LiveSessionCheckoutIntentPolicy } from "../../domain/policies/LiveSessionCheckoutIntentPolicy";

import { LiveSessionCheckoutIntentStatus } from "../../shared/enums/LiveSessionCheckoutIntentStatus";

import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

import { PaymentModel } from "../database/models/PaymentModel";

import { LiveSessionCheckoutIntentModel } from "../database/models/LiveSessionCheckoutIntentModel";

import { PaymentPersistenceMapper } from "../mappers/PaymentPersistenceMapper";

import { LiveSessionCheckoutIntentPersistenceMapper } from "../mappers/LiveSessionCheckoutIntentPersistenceMapper";

import { AppError } from "../../shared/errors/AppError";

const MONGO_ID_PATTERN =
    /^[a-fA-F0-9]{24}$/;

export class MongoLiveSessionCheckoutOrderTransaction
    implements ILiveSessionCheckoutOrderTransaction {

    async execute(
        input: PersistLiveSessionCheckoutOrderInput,
    ): Promise<PersistLiveSessionCheckoutOrderResult> {

        this.validateInput(input);

        const normalizedInput =
            this.normalizeInput(input);

        const session =
            await mongoose.startSession();

        try {

            return await session.withTransaction(
                async () =>
                    this.persistWithinTransaction(
                        normalizedInput,
                        session,
                    ),
                {
                    readConcern: {
                        level: "snapshot",
                    },

                    writeConcern: {
                        w: "majority",
                    },

                    readPreference: "primary",
                },
            );

        } finally {

            await session.endSession();
        }
    }

    // ============================================
    // TRANSACTION ORCHESTRATION
    // ============================================

    private async persistWithinTransaction(
        input: PersistLiveSessionCheckoutOrderInput,
        session: ClientSession,
    ): Promise<PersistLiveSessionCheckoutOrderResult> {

        // ========================================
        // FIND OWNED CHECKOUT INTENT
        // ========================================

        const intentDocument =
            await LiveSessionCheckoutIntentModel.findOne({
                _id: input.checkoutIntentId,

                userId: input.userId,
            }).session(session);

        if (!intentDocument) {

            throw new AppError(
                "Live session checkout intent not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        const checkoutIntent =
            LiveSessionCheckoutIntentPersistenceMapper.toDomain(
                intentDocument,
            );

        // ========================================
        // VALIDATE GATEWAY RESPONSE
        // ========================================

        this.validateGatewayOrder(
            checkoutIntent,
            input.razorpayOrder,
        );

        // ========================================
        // HANDLE IDEMPOTENT PERSISTENCE
        // ========================================

        if (
            checkoutIntent.status ===
            LiveSessionCheckoutIntentStatus.ORDER_CREATED ||

            checkoutIntent.status ===
            LiveSessionCheckoutIntentStatus.COMPLETED
        ) {

            const payment =
                await this.getExistingPayment(
                    checkoutIntent,
                    input.razorpayOrder,
                    session,
                );

            return {
                checkoutIntent,

                payment,

                alreadyPersisted: true,
            };
        }

        // ========================================
        // VALIDATE PERSISTENCE STATE
        // ========================================

        this.validatePersistenceState(
            checkoutIntent,
            input.razorpayOrder,
        );

        // ========================================
        // DETECT EXISTING PAYMENT CONFLICTS
        // ========================================

        const conflictingPayment =
            await PaymentModel.findOne({
                $or: [
                    {
                        reservationAttemptId:
                            checkoutIntent.reservationAttemptId,
                    },
                    {
                        razorpayOrderId:
                            input.razorpayOrder.id,
                    },
                ],
            }).session(session);

        if (conflictingPayment) {

            throw new AppError(
                "Payment already exists without a matching checkout reference",
                HttpStatusCode.CONFLICT,
            );
        }

        // ========================================
        // PREPARE LIVE SESSION PAYMENT
        // ========================================

        const now = new Date();

        const payment: LiveSessionPayment = {

            userId:
                checkoutIntent.userId,

            sourceType:
                RevenueSourceType.LIVE_CLASS,

            sourceId:
                checkoutIntent.liveSessionId,

            liveSessionId:
                checkoutIntent.liveSessionId,

            bookingId:
                checkoutIntent.bookingId,

            reservationAttemptId:
                checkoutIntent.reservationAttemptId,

            razorpayOrderId:
                input.razorpayOrder.id,

            originalAmount:
                checkoutIntent.amount,

            discountAmount: 0,

            amount:
                checkoutIntent.amount,

            currency:
                checkoutIntent.currency,

            status:
                PaymentStatus.CREATED,

            createdAt: now,

            updatedAt: now,
        };

        // ========================================
        // PREALLOCATE PAYMENT DOCUMENT
        // ========================================

        const paymentDocument =
            new PaymentModel(
                PaymentPersistenceMapper.toPersistence(
                    payment,
                ),
            );

        // ========================================
        // COORDINATE CHECKOUT STATE TRANSITION
        // ========================================

        const nextUpdatedAt =
            new Date(
                Math.max(
                    now.getTime(),
                    intentDocument.updatedAt.getTime() + 1,
                ),
            );

        const coordinatedIntent =
            await LiveSessionCheckoutIntentModel.findOneAndUpdate(
                {
                    _id: input.checkoutIntentId,

                    userId: input.userId,

                    bookingId:
                        checkoutIntent.bookingId,

                    reservationAttemptId:
                        checkoutIntent.reservationAttemptId,

                    status:
                        checkoutIntent.status,

                    gatewayRequestStartedAt:
                        checkoutIntent.gatewayRequestStartedAt,

                    razorpayOrderId:
                        checkoutIntent.razorpayOrderId === undefined
                            ? { $exists: false }
                            : checkoutIntent.razorpayOrderId,

                    paymentId: {
                        $exists: false,
                    },

                    updatedAt:
                        intentDocument.updatedAt,
                },
                {
                    $set: {
                        updatedAt:
                            nextUpdatedAt,
                    },
                },
                {
                    new: true,

                    timestamps: false,

                    runValidators: true,

                    session,
                },
            );

        if (!coordinatedIntent) {

            throw new AppError(
                "Checkout state changed before order persistence",
                HttpStatusCode.CONFLICT,
            );
        }

        // ========================================
        // PERSIST PAYMENT
        // ========================================

        await paymentDocument.save({
            session,
        });

        // ========================================
        // LINK PAYMENT TO CHECKOUT INTENT
        // ========================================

        coordinatedIntent.razorpayOrderId =
            input.razorpayOrder.id;

        coordinatedIntent.paymentId =
            paymentDocument._id as mongoose.Types.ObjectId;

        coordinatedIntent.orderCreatedAt =
            new Date();

        coordinatedIntent.status =
            LiveSessionCheckoutIntentStatus.ORDER_CREATED;

        // ========================================
        // SAVE CHECKOUT INTENT
        // ========================================

        await coordinatedIntent.save({
            session,
            timestamps: false,
        });

        // ========================================
        // MAP PERSISTED PAYMENT
        // ========================================

        const persistedPayment =
            this.validatePaymentConsistency(
                PaymentPersistenceMapper.toDomain(
                    paymentDocument,
                ),
                LiveSessionCheckoutIntentPersistenceMapper.toDomain(
                    coordinatedIntent,
                ),
                input.razorpayOrder,
            );

        return {
            checkoutIntent:
                LiveSessionCheckoutIntentPersistenceMapper.toDomain(
                    coordinatedIntent,
                ),

            payment:
                persistedPayment,

            alreadyPersisted: false,
        };
    }

    // ============================================
    // VALIDATE GATEWAY RESPONSE
    // ============================================

    private validateGatewayOrder(
        checkoutIntent: LiveSessionCheckoutIntent,
        razorpayOrder: RazorpayOrder,
    ): void {

        LiveSessionCheckoutIntentPolicy.validatePricing(
            checkoutIntent.amount,
            checkoutIntent.currency,
        );

        LiveSessionCheckoutIntentPolicy.validateReceipt(
            checkoutIntent.receipt,
            checkoutIntent.reservationAttemptId,
        );

        if (
            typeof razorpayOrder.id !== "string" ||

            !razorpayOrder.id.trim() ||

            razorpayOrder.id !== razorpayOrder.id.trim() ||

            !Number.isSafeInteger(
                razorpayOrder.amount,
            ) ||

            razorpayOrder.amount !==
            checkoutIntent.amount ||

            razorpayOrder.currency !==
            checkoutIntent.currency ||

            razorpayOrder.receipt !==
            checkoutIntent.receipt
        ) {

            throw new AppError(
                "Razorpay order details do not match checkout intent",
                HttpStatusCode.CONFLICT,
            );
        }
    }

    // ============================================
    // VALIDATE PERSISTENCE STATE
    // ============================================

    private validatePersistenceState(
        checkoutIntent: LiveSessionCheckoutIntent,
        razorpayOrder: RazorpayOrder,
    ): void {

        const eligibleStatus =
            checkoutIntent.status ===
            LiveSessionCheckoutIntentStatus.CREATING ||

            checkoutIntent.status ===
            LiveSessionCheckoutIntentStatus.RECONCILIATION_REQUIRED;

        if (!eligibleStatus) {

            throw new AppError(
                "Checkout is not eligible for order persistence",
                HttpStatusCode.CONFLICT,
            );
        }

        if (
            !checkoutIntent.gatewayRequestStartedAt ||

            !Number.isFinite(
                checkoutIntent.gatewayRequestStartedAt.getTime(),
            )
        ) {

            throw new AppError(
                "Gateway authorization timestamp is missing or invalid",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        if (
            checkoutIntent.paymentId !== undefined ||

            checkoutIntent.orderCreatedAt !== undefined ||

            checkoutIntent.completedAt !== undefined ||

            checkoutIntent.failedAt !== undefined
        ) {

            throw new AppError(
                "Checkout contains inconsistent payment lifecycle information",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        if (
            checkoutIntent.razorpayOrderId !== undefined &&

            checkoutIntent.razorpayOrderId !==
            razorpayOrder.id
        ) {

            throw new AppError(
                "Checkout is associated with a different Razorpay order",
                HttpStatusCode.CONFLICT,
            );
        }
    }

    // ============================================
    // RETRIEVE EXISTING PAYMENT
    // ============================================

    private async getExistingPayment(
        checkoutIntent: LiveSessionCheckoutIntent,
        razorpayOrder: RazorpayOrder,
        session: ClientSession,
    ): Promise<LiveSessionPayment> {

        if (
            !checkoutIntent.paymentId ||

            !checkoutIntent.razorpayOrderId ||

            !checkoutIntent.orderCreatedAt ||

            checkoutIntent.razorpayOrderId !==
            razorpayOrder.id
        ) {

            throw new AppError(
                "Existing checkout order references are inconsistent",
                HttpStatusCode.CONFLICT,
            );
        }

        const paymentDocument =
            await PaymentModel.findById(
                checkoutIntent.paymentId,
            ).session(session);

        if (!paymentDocument) {

            throw new AppError(
                "Checkout payment record was not found",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        return this.validatePaymentConsistency(
            PaymentPersistenceMapper.toDomain(
                paymentDocument,
            ),
            checkoutIntent,
            razorpayOrder,
        );
    }

    // ============================================
    // VALIDATE PAYMENT CONSISTENCY
    // ============================================

    private validatePaymentConsistency(
        payment: Payment,
        checkoutIntent: LiveSessionCheckoutIntent,
        razorpayOrder: RazorpayOrder,
    ): LiveSessionPayment {

        if (
            payment.sourceType !==
            RevenueSourceType.LIVE_CLASS
        ) {

            throw new AppError(
                "Checkout payment has an invalid revenue source",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        if (
            !payment.paymentId ||

            payment.paymentId !==
            checkoutIntent.paymentId ||

            payment.userId !==
            checkoutIntent.userId ||

            payment.sourceId !==
            checkoutIntent.liveSessionId ||

            payment.liveSessionId !==
            checkoutIntent.liveSessionId ||

            payment.bookingId !==
            checkoutIntent.bookingId ||

            payment.reservationAttemptId !==
            checkoutIntent.reservationAttemptId ||

            payment.razorpayOrderId !==
            razorpayOrder.id ||

            payment.razorpayOrderId !==
            checkoutIntent.razorpayOrderId ||

            payment.amount !==
            checkoutIntent.amount ||

            payment.currency !==
            checkoutIntent.currency ||

            payment.originalAmount !==
            checkoutIntent.amount ||

            payment.discountAmount !== 0
        ) {

            throw new AppError(
                "Persisted payment does not match checkout intent",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        return payment;
    }

    // ============================================
    // VALIDATE INPUT
    // ============================================

    private validateInput(
        input: PersistLiveSessionCheckoutOrderInput,
    ): void {

        if (
            typeof input.checkoutIntentId !== "string" ||

            typeof input.userId !== "string" ||

            !MONGO_ID_PATTERN.test(
                input.checkoutIntentId,
            ) ||

            !MONGO_ID_PATTERN.test(
                input.userId,
            )
        ) {

            throw new AppError(
                "Invalid checkout persistence identity",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            !input.razorpayOrder ||

            typeof input.razorpayOrder !== "object"
        ) {

            throw new AppError(
                "Gateway order response is missing",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    // ============================================
    // NORMALIZE INPUT
    // ============================================

    private normalizeInput(
        input: PersistLiveSessionCheckoutOrderInput,
    ): PersistLiveSessionCheckoutOrderInput {

        return {
            checkoutIntentId:
                input.checkoutIntentId.toLowerCase(),

            userId:
                input.userId.toLowerCase(),

            razorpayOrder: {
                ...input.razorpayOrder,
            },
        };
    }
}