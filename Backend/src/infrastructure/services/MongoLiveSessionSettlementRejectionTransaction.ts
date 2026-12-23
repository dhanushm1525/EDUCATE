import mongoose, { ClientSession } from "mongoose";

import {
    ILiveSessionSettlementRejectionTransaction,
    LiveSessionSettlementRejectionInput,
    LiveSessionSettlementRejectionResult,
} from "../../application/interfaces/services/ILiveSessionSettlementRejectionTransaction";

import { IMongoTeacherEarningTransaction } from "./IMongoTeacherEarningTransaction";

import { LiveSessionPolicy } from "../../domain/policies/LiveSessionPolicy";

import { PaymentStatus } from "../../domain/entities/Payment";

import { LiveSessionStatus } from "../../shared/enums/LiveSessionStatus";
import { LiveSessionCompletionStatus } from "../../shared/enums/LiveSessionCompletionStatus";
import { LiveSessionBookingStatus } from "../../shared/enums/LiveSessionBookingStatus";
import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";
import { EarningStatus } from "../../shared/enums/EarningStatus";
import { RefundStatus } from "../../shared/enums/RefundStatus";
import { UserRole } from "../../shared/enums/UserRole";
import { UserStatus } from "../../shared/enums/UserStatus";

import {
    LiveSessionModel,
    LiveSessionDocument,
} from "../database/models/LiveSessionModel";

import { UserModel } from "../database/models/UserModel";
import { LiveSessionBookingModel } from "../database/models/LiveSessionBookingModel";
import { TeacherEarningModel } from "../database/models/TeacherEarningModel";
import { PaymentModel } from "../database/models/PaymentModel";
import { RefundModel } from "../database/models/RefundModel";

import { LiveSessionPersistenceMapper } from "../mappers/LiveSessionPersistenceMapper";

import { AppError } from "../../shared/errors/AppError";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

// ============================================
// ADMIN SETTLEMENT REJECTION TRANSACTION
// ============================================

export class MongoLiveSessionSettlementRejectionTransaction
    implements ILiveSessionSettlementRejectionTransaction {
    constructor(
        private readonly _teacherEarningTransaction:
            IMongoTeacherEarningTransaction,
    ) { }

    // ============================================
    // EXECUTE ADMINISTRATIVE REJECTION
    // ============================================

    async reject(
        input: LiveSessionSettlementRejectionInput,
    ): Promise<LiveSessionSettlementRejectionResult> {
        if (
            !mongoose.isObjectIdOrHexString(
                input.liveSessionId,
            ) ||
            !mongoose.isObjectIdOrHexString(
                input.adminId,
            )
        ) {
            throw new AppError(
                "Invalid settlement rejection identity",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        // Refund and booking cancellation reasons
        // currently support a maximum of 500 characters.

        if (
            typeof input.reason !== "string" ||
            input.reason.trim().length === 0 ||
            input.reason.trim().length > 500
        ) {
            throw new AppError(
                "Rejection reason must contain between 1 and 500 characters",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            !this.isValidDate(
                input.expectedUpdatedAt,
            )
        ) {
            throw new AppError(
                "Invalid settlement review version",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const normalizedInput:
            LiveSessionSettlementRejectionInput = {
            liveSessionId:
                input.liveSessionId.toLowerCase(),

            adminId:
                input.adminId.toLowerCase(),

            reason:
                input.reason.trim(),

            expectedUpdatedAt:
                new Date(
                    input.expectedUpdatedAt.getTime(),
                ),
        };

        const session =
            await mongoose.startSession();

        try {
            return await session.withTransaction(
                async () =>
                    this.rejectWithinTransaction(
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
    // REJECT WITHIN DATABASE TRANSACTION
    // ============================================

    private async rejectWithinTransaction(
        input: LiveSessionSettlementRejectionInput,

        session: ClientSession,
    ): Promise<LiveSessionSettlementRejectionResult> {
        // ============================================
        // VERIFY ACTIVE ADMINISTRATOR
        // ============================================

        const activeAdmin =
            await UserModel.exists({
                _id: input.adminId,

                role: UserRole.ADMIN,

                status: UserStatus.ACTIVE,
            }).session(session);

        if (!activeAdmin) {
            throw new AppError(
                "Only an active administrator can reject settlements",
                HttpStatusCode.FORBIDDEN,
            );
        }

        // ============================================
        // FIND LIVE SESSION
        // ============================================

        const liveSession =
            await LiveSessionModel.findById(
                input.liveSessionId,
            ).session(session);

        if (!liveSession) {
            throw new AppError(
                "Live session not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        // ============================================
        // VALIDATE SESSION STATUS
        // ============================================

        if (
            liveSession.status !==
            LiveSessionStatus.COMPLETED
        ) {
            throw new AppError(
                "Only completed live sessions can be rejected",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // PREVENT REJECTION AFTER EARNINGS RELEASE
        // ============================================

        if (
            liveSession.earningsReleasedAt != null ||
            liveSession.completionValidatedAt != null
        ) {
            throw new AppError(
                "Live session earnings have already been released or validated",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // HANDLE REPEATED REJECTION
        // ============================================

        if (
            liveSession.completionStatus ===
            LiveSessionCompletionStatus.REJECTED
        ) {
            return this.getExistingRejectionResult(
                liveSession,

                input,

                session,
            );
        }

        // ============================================
        // VALIDATE REVIEW ELIGIBILITY
        // ============================================

        if (
            liveSession.completionStatus !==
            LiveSessionCompletionStatus.REVIEW_REQUIRED
        ) {
            throw new AppError(
                "Live session is not awaiting administrative review",
                HttpStatusCode.CONFLICT,
            );
        }

        if (
            liveSession.completionReviewedBy != null ||
            liveSession.completionReviewedAt != null ||
            liveSession.completionReviewReason != null
        ) {
            throw new AppError(
                "An administrative decision has already been recorded",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // VALIDATE CONCURRENCY VERSION
        // ============================================

        if (
            !this.isValidDate(
                liveSession.updatedAt,
            ) ||
            liveSession.updatedAt.getTime() !==
            input.expectedUpdatedAt.getTime()
        ) {
            throw new AppError(
                "Live session information has changed. Refresh and review the session again.",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // VALIDATE SEAT COUNTERS
        // ============================================

        try {
            LiveSessionPolicy.validateSeatCounters(
                liveSession.maxParticipants,

                liveSession.reservedSeats,

                liveSession.confirmedSeats,
            );
        } catch (error: unknown) {
            throw new AppError(
                error instanceof Error
                    ? error.message
                    : "Invalid live session seat counters",

                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // CHECK OUTSTANDING RESERVATIONS
        // ============================================

        const outstandingReservation =
            await LiveSessionBookingModel.exists({
                liveSessionId: liveSession._id,

                status:
                    LiveSessionBookingStatus.RESERVED,
            }).session(session);

        if (
            liveSession.reservedSeats !== 0 ||
            outstandingReservation
        ) {
            throw new AppError(
                "Outstanding reservations must be resolved before settlement rejection",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // FIND CONFIRMED PAID BOOKINGS
        // ============================================

        const bookings =
            await LiveSessionBookingModel.find({
                liveSessionId: liveSession._id,

                status:
                    LiveSessionBookingStatus.CONFIRMED,
            })
                .sort({ _id: 1 })
                .session(session);

        if (
            bookings.length !==
            liveSession.confirmedSeats
        ) {
            throw new AppError(
                "Confirmed booking counters are inconsistent",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // VALIDATE BOOKING IDENTITIES
        // ============================================

        const bookingPaymentIds =
            new Set<string>();

        for (const booking of bookings) {
            if (
                !booking.paymentId ||
                !this.isValidDate(booking.bookedAt) ||
                booking.cancelledAt != null ||
                booking.refundedAt != null ||
                booking.userId.toString() ===
                liveSession.teacherId.toString() ||
                !Number.isSafeInteger(
                    booking.amount,
                ) ||
                booking.amount <= 0 ||
                booking.currency !== "INR"
            ) {
                throw new AppError(
                    "Invalid confirmed live session booking",
                    HttpStatusCode.CONFLICT,
                );
            }

            const paymentId =
                booking.paymentId.toString();

            if (
                bookingPaymentIds.has(paymentId)
            ) {
                throw new AppError(
                    "Duplicate booking payment reference",
                    HttpStatusCode.CONFLICT,
                );
            }

            bookingPaymentIds.add(paymentId);
        }

        // ============================================
        // VERIFY UNREVERSED SESSION EARNINGS
        // ============================================

        const earnings =
            await TeacherEarningModel.find({
                sourceType:
                    RevenueSourceType.LIVE_CLASS,

                sourceId: liveSession._id,

                status: {
                    $in: [
                        EarningStatus.PENDING,

                        EarningStatus.AVAILABLE,
                    ],
                },
            }).session(session);

        if (
            earnings.length !== bookings.length
        ) {
            throw new AppError(
                "Session earnings do not match confirmed bookings",
                HttpStatusCode.CONFLICT,
            );
        }

        for (const earning of earnings) {
            if (
                !bookingPaymentIds.has(
                    earning.paymentId.toString(),
                ) ||
                earning.teacherId.toString() !==
                liveSession.teacherId.toString() ||
                earning.status !==
                EarningStatus.PENDING
            ) {
                throw new AppError(
                    "Invalid or previously released session earning",
                    HttpStatusCode.CONFLICT,
                );
            }
        }

        const now = new Date();

        const adminObjectId =
            new mongoose.Types.ObjectId(
                input.adminId,
            );

        // ============================================
        // RECORD REJECTION ATOMICALLY
        // ============================================

        const updatedSession =
            await LiveSessionModel.findOneAndUpdate(
                {
                    _id: liveSession._id,

                    status:
                        LiveSessionStatus.COMPLETED,

                    completionStatus:
                        LiveSessionCompletionStatus.REVIEW_REQUIRED,

                    updatedAt:
                        input.expectedUpdatedAt,

                    reservedSeats: 0,

                    confirmedSeats:
                        liveSession.confirmedSeats,

                    earningsReleasedAt: null,

                    completionValidatedAt: null,

                    completionReviewedBy: null,

                    completionReviewedAt: null,

                    completionReviewReason: null,
                },

                {
                    $set: {
                        completionStatus:
                            LiveSessionCompletionStatus.REJECTED,

                        completionReviewedBy:
                            adminObjectId,

                        completionReviewedAt: now,

                        completionReviewReason:
                            input.reason,

                        confirmedSeats: 0,

                        updatedAt: new Date(
                            Math.max(
                                now.getTime(),

                                liveSession.updatedAt.getTime() + 1,
                            ),
                        ),
                    },

                    $unset: {
                        settlementRetryAfter: 1,

                        settlementRetryClaimId: 1,

                        settlementLastError: 1,
                    },
                },

                {
                    returnDocument: "after",

                    runValidators: true,

                    timestamps: false,

                    session,
                },
            );

        if (!updatedSession) {
            throw new AppError(
                "Unable to reject settlement because its state has changed",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // CREATE REFUND REQUESTS
        // ============================================

        const refundIds: string[] = [];

        let refundAmount = 0;

        for (const booking of bookings) {
            // ==========================================
            // FIND AND VALIDATE ASSOCIATED PAYMENT
            // ==========================================

            const payment =
                await PaymentModel.findOne({
                    _id: booking.paymentId,

                    userId: booking.userId,

                    sourceType:
                        RevenueSourceType.LIVE_CLASS,

                    sourceId: liveSession._id,

                    liveSessionId: liveSession._id,

                    bookingId: booking._id,

                    reservationAttemptId:
                        booking.reservationAttemptId,
                }).session(session);

            if (
                !payment ||
                payment.status !==
                PaymentStatus.PAID ||
                !this.isValidDate(payment.paidAt) ||
                !payment.razorpayPaymentId ||
                payment.amount !== booking.amount ||
                payment.currency !== booking.currency ||
                payment.currency !== "INR" ||
                !Number.isSafeInteger(
                    payment.amount,
                ) ||
                payment.amount <= 0
            ) {
                throw new AppError(
                    "Invalid payment for confirmed booking",
                    HttpStatusCode.CONFLICT,
                );
            }

            const paymentId =
                payment._id.toString();

            // ==========================================
            // PREVENT DUPLICATE REFUNDS
            // ==========================================

            const existingRefund =
                await RefundModel.exists({
                    paymentId: payment._id,
                }).session(session);

            if (existingRefund) {
                throw new AppError(
                    "A refund already exists for this booking payment",
                    HttpStatusCode.CONFLICT,
                );
            }

            // ==========================================
            // REVERSE PENDING EARNINGS
            // ==========================================

            await this._teacherEarningTransaction
                .reversePending(
                    {
                        paymentId,

                        sourceType:
                            RevenueSourceType.LIVE_CLASS,

                        sourceId:
                            input.liveSessionId,

                        teacherId:
                            liveSession.teacherId.toString(),

                        learnerId:
                            booking.userId.toString(),

                        grossAmount:
                            payment.amount,

                        currency:
                            payment.currency,
                    },

                    session,
                );

            // ==========================================
            // MARK BOOKING AS REFUND PENDING
            // ==========================================

            booking.status =
                LiveSessionBookingStatus.REFUND_PENDING;

            booking.cancelledAt = now;

            booking.cancelledBy =
                adminObjectId;

            booking.cancellationReason =
                input.reason;

            await booking.save({
                session,
            });

            // ==========================================
            // CREATE FULL REFUND REQUEST
            // ==========================================

            const [refund] =
                await RefundModel.create(
                    [
                        {
                            paymentId:
                                payment._id,

                            userId:
                                booking.userId,

                            requestId:
                                `live-session-cancelled:${paymentId}`,

                            amount:
                                payment.amount,

                            currency: "INR",

                            reason:
                                input.reason,

                            status:
                                RefundStatus.REQUESTED,

                            requestedBy:
                                adminObjectId,

                            requestedAt: now,
                        },
                    ],

                    {
                        session,
                    },
                );

            refundIds.push(
                refund._id.toString(),
            );

            refundAmount += payment.amount;

            if (
                !Number.isSafeInteger(
                    refundAmount,
                )
            ) {
                throw new AppError(
                    "Invalid total refund amount",
                    HttpStatusCode.CONFLICT,
                );
            }
        }

        // ============================================
        // RETURN REJECTION RESULT
        // ============================================

        return {
            liveSession:
                LiveSessionPersistenceMapper.toDomain(
                    updatedSession,
                ),

            outcome: "rejected",

            refundIds,

            refundedBookingCount:
                refundIds.length,

            refundAmount,
        };
    }

    // ============================================
    // HANDLE IDENTICAL REJECTION RETRIES
    // ============================================

    private async getExistingRejectionResult(
        liveSession: LiveSessionDocument,

        input: LiveSessionSettlementRejectionInput,

        session: ClientSession,
    ): Promise<LiveSessionSettlementRejectionResult> {
        const reviewedAt =
            liveSession.completionReviewedAt;

        if (
            liveSession.completionReviewedBy?.toString() !==
            input.adminId ||
            liveSession.completionReviewReason !==
            input.reason ||
            !this.isValidDate(reviewedAt) ||
            liveSession.confirmedSeats !== 0 ||
            liveSession.reservedSeats !== 0
        ) {
            throw new AppError(
                "This settlement has already been rejected or has an inconsistent review state",
                HttpStatusCode.CONFLICT,
            );
        }

        // Retrieve bookings affected by this exact
        // administrative decision.

        const bookings =
            await LiveSessionBookingModel.find({
                liveSessionId: liveSession._id,

                cancelledBy:
                    input.adminId,

                cancelledAt:
                    reviewedAt,

                cancellationReason:
                    input.reason,

                status: {
                    $in: [
                        LiveSessionBookingStatus.REFUND_PENDING,

                        LiveSessionBookingStatus.REFUNDED,
                    ],
                },
            }).session(session);

        const refundIds: string[] = [];

        let refundAmount = 0;

        for (const booking of bookings) {
            if (
                !booking.paymentId ||
                !this.isValidDate(
                    booking.bookedAt,
                )
            ) {
                throw new AppError(
                    "Existing rejection booking is inconsistent",
                    HttpStatusCode.CONFLICT,
                );
            }

            const paymentId =
                booking.paymentId.toString();

            const refund =
                await RefundModel.findOne({
                    paymentId:
                        booking.paymentId,

                    userId:
                        booking.userId,

                    requestId:
                        `live-session-cancelled:${paymentId}`,

                    requestedBy:
                        input.adminId,

                    requestedAt:
                        reviewedAt,

                    reason:
                        input.reason,
                }).session(session);

            if (
                !refund ||
                refund.amount !== booking.amount ||
                refund.currency !== booking.currency ||
                !Number.isSafeInteger(
                    refund.amount,
                ) ||
                refund.amount <= 0
            ) {
                throw new AppError(
                    "Existing rejection refund information is inconsistent",
                    HttpStatusCode.CONFLICT,
                );
            }

            refundIds.push(
                refund._id.toString(),
            );

            refundAmount += refund.amount;

            if (
                !Number.isSafeInteger(
                    refundAmount,
                )
            ) {
                throw new AppError(
                    "Invalid existing refund amount",
                    HttpStatusCode.CONFLICT,
                );
            }
        }

        return {
            liveSession:
                LiveSessionPersistenceMapper.toDomain(
                    liveSession,
                ),

            outcome:
                "already_rejected",

            refundIds,

            refundedBookingCount:
                refundIds.length,

            refundAmount,
        };
    }

    // ============================================
    // VALIDATE DATE
    // ============================================

    private isValidDate(
        value: unknown,
    ): value is Date {
        return (
            value instanceof Date &&
            Number.isFinite(
                value.getTime(),
            )
        );
    }
}