import mongoose, { ClientSession, Types } from "mongoose";

import {
    CancelLiveSessionBookingInput,
    CancelLiveSessionBookingResult,
    ILiveSessionBookingCancellationTransaction,
} from "../../application/interfaces/services/ILiveSessionBookingCancellationTransaction";

import { IMongoTeacherEarningTransaction } from "./IMongoTeacherEarningTransaction";

import { LiveSessionCancellationPolicy } from "../../domain/policies/LiveSessionCancellationPolicy";

import { PaymentStatus } from "../../domain/entities/Payment";

import { RefundStatus } from "../../shared/enums/RefundStatus";

import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";

import { LiveSessionBookingStatus } from "../../shared/enums/LiveSessionBookingStatus";

import { LiveSessionStatus } from "../../shared/enums/LiveSessionStatus";

import { LiveSessionBookingModel } from "../database/models/LiveSessionBookingModel";

import { LiveSessionModel } from "../database/models/LiveSessionModel";

import { PaymentModel } from "../database/models/PaymentModel";

import { RefundModel } from "../database/models/RefundModel";

import { LiveSessionPersistenceMapper } from "../mappers/LiveSessionPersistenceMapper";

import { LiveSessionBookingPersistenceMapper } from "../mappers/LiveSessionBookingPersistenceMapper";

import { AppError } from "../../shared/errors/AppError";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoLiveSessionBookingCancellationTransaction
    implements ILiveSessionBookingCancellationTransaction {

    constructor(
        private readonly _teacherEarningTransaction:
            IMongoTeacherEarningTransaction,
    ) { }

    // ============================================
    // EXECUTE BOOKING CANCELLATION
    // ============================================

    async execute(
        input: CancelLiveSessionBookingInput,
    ): Promise<CancelLiveSessionBookingResult> {

        // ============================================
        // VALIDATE INPUT
        // ============================================

        const mongoIdPattern =
            /^[a-fA-F0-9]{24}$/;

        const uuidPattern =
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

        if (
            !mongoIdPattern.test(input.bookingId) ||

            !mongoIdPattern.test(input.userId) ||

            !uuidPattern.test(input.reservationAttemptId)
        ) {

            throw new AppError(
                "Invalid booking cancellation identity",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        try {

            LiveSessionCancellationPolicy.validateReason(
                input.reason,
            );

        } catch (error: unknown) {

            throw new AppError(
                error instanceof Error
                    ? error.message
                    : "Invalid cancellation reason",

                HttpStatusCode.BAD_REQUEST,
            );
        }

        const normalizedInput: CancelLiveSessionBookingInput = {

            bookingId:
                input.bookingId.toLowerCase(),

            userId:
                input.userId.toLowerCase(),

            reservationAttemptId:
                input.reservationAttemptId.toLowerCase(),

            reason:
                input.reason.trim(),
        };

        const session =
            await mongoose.startSession();

        try {

            return await session.withTransaction(
                async () =>
                    this.cancelWithinTransaction(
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
    // CANCEL WITHIN TRANSACTION
    // ============================================

    private async cancelWithinTransaction(
        input: CancelLiveSessionBookingInput,
        session: ClientSession,
    ): Promise<CancelLiveSessionBookingResult> {

        // ============================================
        // FIND OWNED BOOKING
        // ============================================

        const booking =
            await LiveSessionBookingModel.findOne({

                _id: input.bookingId,

                userId: input.userId,

            }).session(session);

        if (!booking) {

            throw new AppError(
                "Live session booking not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        if (
            booking.reservationAttemptId !==
            input.reservationAttemptId
        ) {

            throw new AppError(
                "Booking attempt has changed",
                HttpStatusCode.CONFLICT,
            );
        }

        if (
            !booking.paymentId ||
            !booking.bookedAt
        ) {

            throw new AppError(
                "Only confirmed paid bookings can be cancelled",
                HttpStatusCode.CONFLICT,
            );
        }

        const bookingId =
            booking._id.toString();

        const liveSessionId =
            booking.liveSessionId.toString();

        const paymentId =
            booking.paymentId.toString();

        const refundRequestId =
            `live-session-cancelled:${paymentId}`;

        // ============================================
        // FIND ASSOCIATED PAYMENT
        // ============================================

        const payment =
            await PaymentModel.findOne({

                _id: booking.paymentId,

                userId: input.userId,

                sourceType:
                    RevenueSourceType.LIVE_CLASS,

                sourceId:
                    booking.liveSessionId,

                liveSessionId:
                    booking.liveSessionId,

                bookingId:
                    booking._id,

                reservationAttemptId:
                    input.reservationAttemptId,

            }).session(session);

        if (
            !payment ||

            !payment.paidAt ||

            !payment.razorpayPaymentId ||

            payment.amount !== booking.amount ||

            payment.currency !== booking.currency ||

            payment.currency !== "INR"
        ) {

            throw new AppError(
                "Associated booking payment is invalid",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // HANDLE REPEATED CANCELLATION
        // ============================================

        if (
            booking.status ===
            LiveSessionBookingStatus.REFUND_PENDING ||

            booking.status ===
            LiveSessionBookingStatus.REFUNDED
        ) {

            const existingRefund =
                await RefundModel.findOne({

                    requestId:
                        refundRequestId,

                    paymentId:
                        payment._id,

                    userId:
                        booking.userId,

                }).session(session);

            if (
                !existingRefund ||

                !booking.cancelledAt ||

                existingRefund.amount !==
                payment.amount ||

                existingRefund.currency !==
                payment.currency
            ) {

                throw new AppError(
                    "Existing cancellation state is inconsistent",
                    HttpStatusCode.CONFLICT,
                );
            }

            if (
                booking.status ===
                LiveSessionBookingStatus.REFUNDED
            ) {

                if (
                    payment.status !==
                    PaymentStatus.REFUNDED ||

                    existingRefund.status !==
                    RefundStatus.PROCESSED ||

                    !booking.refundedAt
                ) {

                    throw new AppError(
                        "Existing refund state is inconsistent",
                        HttpStatusCode.CONFLICT,
                    );
                }

            } else {

                if (
                    payment.status !==
                    PaymentStatus.PAID ||

                    existingRefund.status ===
                    RefundStatus.PROCESSED
                ) {

                    throw new AppError(
                        "Pending refund state is inconsistent",
                        HttpStatusCode.CONFLICT,
                    );
                }
            }

            return {

                bookingId,

                liveSessionId,

                refundId:
                    existingRefund._id.toString(),

                alreadyCancelled:
                    true,
            };
        }

        // ============================================
        // VALIDATE CURRENT BOOKING STATUS
        // ============================================

        if (
            booking.status !==
            LiveSessionBookingStatus.CONFIRMED ||

            payment.status !==
            PaymentStatus.PAID
        ) {

            throw new AppError(
                "Booking is not eligible for cancellation",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // FIND LIVE SESSION
        // ============================================

        const liveSession =
            await LiveSessionModel.findById(
                booking.liveSessionId,
            ).session(session);

        if (!liveSession) {

            throw new AppError(
                "Live session not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        const now =
            new Date();

        const domainSession =
            LiveSessionPersistenceMapper.toDomain(
                liveSession,
            );

        const domainBooking =
            LiveSessionBookingPersistenceMapper.toDomain(
                booking,
            );

        // ============================================
        // ENFORCE CANCELLATION POLICY
        // ============================================

        if (
            !LiveSessionCancellationPolicy.canLearnerCancel(
                domainSession,
                domainBooking,
                input.userId,
                now,
            )
        ) {

            throw new AppError(
                "Bookings can only be cancelled at least 24 hours before a scheduled live session starts",
                HttpStatusCode.CONFLICT,
            );
        }

        const refundAmount =
            LiveSessionCancellationPolicy
                .calculateFullRefundAmount(
                    domainBooking,
                );

        // ============================================
        // PREVENT DUPLICATE REFUND REQUESTS
        // ============================================

        const existingRefund =
            await RefundModel.exists({
                paymentId: payment._id,
            }).session(session);

        if (existingRefund) {

            throw new AppError(
                "A refund request already exists for this payment",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // VALIDATE SEAT COUNTERS
        // ============================================

        if (
            !Number.isSafeInteger(
                liveSession.confirmedSeats,
            ) ||

            !Number.isSafeInteger(
                liveSession.reservedSeats,
            ) ||

            liveSession.confirmedSeats <= 0 ||

            liveSession.reservedSeats < 0 ||

            liveSession.confirmedSeats +
            liveSession.reservedSeats >
            liveSession.maxParticipants
        ) {

            throw new AppError(
                "Invalid live session seat counters",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // RELEASE CONFIRMED SEAT
        // ============================================

        const nextUpdatedAt =
            new Date(
                Math.max(
                    Date.now(),
                    liveSession.updatedAt.getTime() + 1,
                ),
            );

        const updatedSession =
            await LiveSessionModel.findOneAndUpdate(
                {
                    _id:
                        liveSession._id,

                    status:
                        LiveSessionStatus.SCHEDULED,

                    updatedAt:
                        liveSession.updatedAt,

                    confirmedSeats:
                        liveSession.confirmedSeats,

                    reservedSeats:
                        liveSession.reservedSeats,
                },
                {
                    $inc: {
                        confirmedSeats: -1,
                    },

                    $set: {
                        updatedAt:
                            nextUpdatedAt,
                    },
                },
                {
                    new: true,

                    runValidators: true,

                    timestamps: false,

                    session,
                },
            );

        if (!updatedSession) {

            throw new AppError(
                "Unable to release confirmed seat",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // REVERSE PENDING TEACHER EARNING
        // ============================================

        await this._teacherEarningTransaction
            .reversePending(
                {
                    paymentId,

                    sourceType:
                        RevenueSourceType.LIVE_CLASS,

                    sourceId:
                        liveSessionId,

                    teacherId:
                        liveSession.teacherId.toString(),

                    learnerId:
                        input.userId,

                    grossAmount:
                        payment.amount,

                    currency:
                        payment.currency,
                },
                session,
            );

        // ============================================
        // MARK BOOKING AS REFUND PENDING
        // ============================================

        booking.status =
            LiveSessionBookingStatus.REFUND_PENDING;

        booking.cancelledAt =
            now;

        booking.cancellationReason =
            input.reason;

        booking.cancelledBy =
            new Types.ObjectId(input.userId);

        await booking.save({ session });

        // ============================================
        // CREATE INTERNAL REFUND REQUEST
        // ============================================

        const [refund] =
            await RefundModel.create(
                [
                    {
                        paymentId:
                            payment._id,

                        userId:
                            booking.userId,

                        requestId:
                            refundRequestId,

                        amount:
                            refundAmount,

                        currency:
                            "INR",

                        reason:
                            input.reason,

                        status:
                            RefundStatus.REQUESTED,

                        requestedBy:
                            new Types.ObjectId(
                                input.userId,
                            ),

                        requestedAt:
                            now,
                    },
                ],
                { session },
            );

        // ============================================
        // RETURN CANCELLATION RESULT
        // ============================================

        return {

            bookingId,

            liveSessionId,

            refundId:
                refund._id.toString(),

            alreadyCancelled:
                false,
        };
    }
}