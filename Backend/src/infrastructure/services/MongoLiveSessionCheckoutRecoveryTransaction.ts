import mongoose, { ClientSession } from "mongoose";

import {
    CheckoutRecoveryResult,
    FailExpiredCheckoutInput,
    ILiveSessionCheckoutRecoveryTransaction,
    MarkCheckoutForReconciliationInput,
} from "../../application/interfaces/services/ILiveSessionCheckoutRecoveryTransaction";

import type { RazorpayOrder } from "../../application/interfaces/services/IPaymentGateway";

import { LiveSessionCheckoutIntent } from "../../domain/entities/LiveSessionCheckoutIntent";

import { LiveSessionCheckoutIntentPolicy } from "../../domain/policies/LiveSessionCheckoutIntentPolicy";

import { LiveSessionBookingStatus } from "../../shared/enums/LiveSessionBookingStatus";

import { LiveSessionCheckoutIntentStatus } from "../../shared/enums/LiveSessionCheckoutIntentStatus";

import { LiveSessionCheckoutIntentModel } from "../database/models/LiveSessionCheckoutIntentModel";

import { LiveSessionBookingModel } from "../database/models/LiveSessionBookingModel";

import { LiveSessionCheckoutIntentPersistenceMapper } from "../mappers/LiveSessionCheckoutIntentPersistenceMapper";

import { AppError } from "../../shared/errors/AppError";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoLiveSessionCheckoutRecoveryTransaction
    implements ILiveSessionCheckoutRecoveryTransaction {

    // ============================================
    // SAFELY FAIL EXPIRED UNUSED CHECKOUT
    // ============================================

    async failExpiredClaim(
        input: FailExpiredCheckoutInput,
    ): Promise<CheckoutRecoveryResult> {

        this.validateId(input.checkoutIntentId);

        return this.runTransaction(
            async (session) => {

                const now = new Date();

                const document =
                    await LiveSessionCheckoutIntentModel
                        .findById(input.checkoutIntentId)
                        .session(session);

                if (!document) {
                    return { changed: false };
                }

                const intent =
                    LiveSessionCheckoutIntentPersistenceMapper
                        .toDomain(document);

                // ============================================
                // VERIFY SAFE FAILURE ELIGIBILITY
                // ============================================

                if (
                    !LiveSessionCheckoutIntentPolicy
                        .canFailBeforeGatewayRequest(intent) ||

                    !LiveSessionCheckoutIntentPolicy
                        .isReservationExpired(intent, now)
                ) {

                    return { changed: false };
                }

                // ============================================
                // DETACH CHECKOUT FROM EXPIRED BOOKING
                // ============================================

                const detachedBooking =
                    await LiveSessionBookingModel.findOneAndUpdate(
                        {
                            _id: document.bookingId,

                            userId: document.userId,

                            liveSessionId: document.liveSessionId,

                            reservationAttemptId:
                                document.reservationAttemptId,

                            checkoutIntentId: document._id,

                            status:
                                LiveSessionBookingStatus.EXPIRED,

                            amount: document.amount,

                            currency: document.currency,

                            reservationExpiresAt: {
                                $eq: document.reservationExpiresAt,
                                $lte: now,
                            },

                            paymentId: {
                                $exists: false,
                            },

                            bookedAt: {
                                $exists: false,
                            },

                            refundedAt: {
                                $exists: false,
                            },
                        },
                        {
                            $unset: {
                                checkoutIntentId: "",
                            },
                        },
                        {
                            new: true,
                            runValidators: true,
                            session,
                        },
                    );

                if (!detachedBooking) {

                    return { changed: false };
                }

                // ============================================
                // MARK CHECKOUT AS FAILED
                // ============================================

                const failedIntent =
                    await LiveSessionCheckoutIntentModel
                        .findOneAndUpdate(
                            {
                                _id: document._id,

                                status:
                                    LiveSessionCheckoutIntentStatus.CLAIMED,

                                gatewayRequestStartedAt: {
                                    $exists: false,
                                },

                                razorpayOrderId: {
                                    $exists: false,
                                },

                                paymentId: {
                                    $exists: false,
                                },

                                reservationExpiresAt: {
                                    $lte: now,
                                },
                            },
                            {
                                $set: {
                                    status:
                                        LiveSessionCheckoutIntentStatus.FAILED,

                                    failedAt: now,

                                    failureReason:
                                        "Reservation expired before gateway authorization",
                                },
                            },
                            {
                                new: true,
                                runValidators: true,
                                session,
                            },
                        );

                if (!failedIntent) {

                    throw new AppError(
                        "Unable to safely fail expired checkout",
                        HttpStatusCode.CONFLICT,
                    );
                }

                return { changed: true };
            },
        );
    }

    // ============================================
    // MARK UNCERTAIN CHECKOUT FOR RECONCILIATION
    // ============================================

    async markForReconciliation(
        input: MarkCheckoutForReconciliationInput,
    ): Promise<CheckoutRecoveryResult> {

        this.validateId(input.checkoutIntentId);

        const reason = input.reason.trim().slice(0, 1000);

        if (!reason) {

            throw new AppError(
                "Checkout recovery reason is required",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        return this.runTransaction(
            async (session) => {

                const document =
                    await LiveSessionCheckoutIntentModel
                        .findById(input.checkoutIntentId)
                        .session(session);

                if (!document) {
                    return { changed: false };
                }

                const intent =
                    LiveSessionCheckoutIntentPersistenceMapper
                        .toDomain(document);

                // ============================================
                // PROTECT RESOLVED CHECKOUT STATES
                // ============================================

                if (
                    !LiveSessionCheckoutIntentPolicy
                        .requiresReconciliation(intent)
                ) {

                    return { changed: false };
                }

                if (
                    !intent.gatewayRequestStartedAt ||

                    intent.paymentId !== undefined
                ) {

                    throw new AppError(
                        "Invalid checkout reconciliation state",
                        HttpStatusCode.INTERNAL_SERVER_ERROR,
                    );
                }

                // ============================================
                // VALIDATE KNOWN GATEWAY ORDER
                // ============================================

                const knownOrderId =
                    this.resolveKnownOrderId(
                        intent,
                        input.razorpayOrder,
                    );

                // ============================================
                // HANDLE REPEATED RECOVERY REQUEST
                // ============================================

                if (
                    intent.status ===
                        LiveSessionCheckoutIntentStatus.RECONCILIATION_REQUIRED &&

                    intent.razorpayOrderId === knownOrderId &&

                    intent.reconciliationRequiredAt
                ) {

                    return { changed: false };
                }

                const now = new Date();

                // ============================================
                // UPDATE CHECKOUT STATE
                // ============================================

                const updatedIntent =
                    await LiveSessionCheckoutIntentModel
                        .findOneAndUpdate(
                            {
                                _id: document._id,

                                status: intent.status,

                                gatewayRequestStartedAt:
                                    intent.gatewayRequestStartedAt,

                                paymentId: {
                                    $exists: false,
                                },

                                razorpayOrderId:
                                    intent.razorpayOrderId === undefined
                                        ? { $exists: false }
                                        : intent.razorpayOrderId,
                            },
                            {
                                $set: {
                                    status:
                                        LiveSessionCheckoutIntentStatus.RECONCILIATION_REQUIRED,

                                    reconciliationRequiredAt:
                                        intent.reconciliationRequiredAt ?? now,

                                    failureReason: reason,

                                    ...(knownOrderId !== undefined
                                        ? {
                                            razorpayOrderId: knownOrderId,
                                        }
                                        : {}),
                                },
                            },
                            {
                                new: true,
                                runValidators: true,
                                session,
                            },
                        );

                if (!updatedIntent) {

                    throw new AppError(
                        "Unable to update checkout reconciliation state",
                        HttpStatusCode.CONFLICT,
                    );
                }

                return { changed: true };
            },
        );
    }

    // ============================================
    // VALIDATE AND RESOLVE GATEWAY ORDER IDENTITY
    // ============================================

    private resolveKnownOrderId(
        intent: LiveSessionCheckoutIntent,
        razorpayOrder?: RazorpayOrder,
    ): string | undefined {

        if (!razorpayOrder) {

            return intent.razorpayOrderId;
        }

        if (
            typeof razorpayOrder.id !== "string" ||

            !/^order_[a-zA-Z0-9]+$/.test(razorpayOrder.id) ||

            razorpayOrder.amount !== intent.amount ||

            razorpayOrder.currency !== intent.currency ||

            razorpayOrder.receipt !== intent.receipt
        ) {

            throw new AppError(
                "Gateway order does not match checkout intent",
                HttpStatusCode.CONFLICT,
            );
        }

        if (
            intent.razorpayOrderId !== undefined &&

            intent.razorpayOrderId !== razorpayOrder.id
        ) {

            throw new AppError(
                "Conflicting gateway order identity",
                HttpStatusCode.CONFLICT,
            );
        }

        return razorpayOrder.id;
    }

    // ============================================
    // VALIDATE CHECKOUT ID
    // ============================================

    private validateId(id: string): void {

        if (
            typeof id !== "string" ||

            !/^[a-fA-F0-9]{24}$/.test(id)
        ) {

            throw new AppError(
                "Invalid checkout intent identity",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    // ============================================
    // SHARED TRANSACTION EXECUTION
    // ============================================

    private async runTransaction<T>(
        operation: (
            session: ClientSession,
        ) => Promise<T>,
    ): Promise<T> {

        const session =
            await mongoose.startSession();

        try {

            return await session.withTransaction(
                async () => operation(session),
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
}