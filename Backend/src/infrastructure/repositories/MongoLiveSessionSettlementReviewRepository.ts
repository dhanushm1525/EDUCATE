import mongoose, { ClientSession } from "mongoose";

import {
    ILiveSessionSettlementReviewRepository,
    LiveSessionSettlementReviewQuery,
    LiveSessionSettlementReviewDetails,
    LiveSessionSettlementReviewHostAttendance,
    LiveSessionSettlementReviewBooking,
} from "../../domain/repositories/liveSessionRepositories/ILiveSessionSettlementReviewRepository";

import { LiveSessionPayment } from "../../domain/entities/Payment";

import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";

import { LiveSessionModel } from "../database/models/LiveSessionModel";
import { UserModel } from "../database/models/UserModel";
import { LiveSessionAttendanceModel } from "../database/models/LiveSessionAttendanceModel";
import { AttendanceIntervalModel } from "../database/models/AttendanceIntervalModel";
import { LiveSessionBookingModel } from "../database/models/LiveSessionBookingModel";
import { PaymentModel } from "../database/models/PaymentModel";
import { TeacherEarningModel } from "../database/models/TeacherEarningModel";
import { RefundModel } from "../database/models/RefundModel";

import { LiveSessionPersistenceMapper } from "../mappers/LiveSessionPersistenceMapper";
import { LiveSessionAttendancePersistenceMapper } from "../mappers/LiveSessionAttendancePersistenceMapper";
import { AttendanceIntervalPersistenceMapper } from "../mappers/AttendanceIntervalPersistenceMapper";
import { LiveSessionBookingPersistenceMapper } from "../mappers/LiveSessionBookingPersistenceMapper";
import { PaymentPersistenceMapper } from "../mappers/PaymentPersistenceMapper";
import { TeacherEarningPersistenceMapper } from "../mappers/TeacherEarningPersistenceMapper";
import { RefundPersistenceMapper } from "../mappers/RefundPersistenceMapper";

import { AppError } from "../../shared/errors/AppError";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoLiveSessionSettlementReviewRepository
    implements ILiveSessionSettlementReviewRepository {
    private static readonly MAX_HOST_INTERVALS = 100;

    // ============================================
    // GET SETTLEMENT REVIEW DETAILS
    // ============================================

    async findDetails(
        liveSessionId: string,

        query: LiveSessionSettlementReviewQuery,
    ): Promise<LiveSessionSettlementReviewDetails | null> {
        if (
            !mongoose.isObjectIdOrHexString(liveSessionId)
        ) {
            throw new AppError(
                "Invalid live session identity",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            !Number.isSafeInteger(query.page) ||
            query.page < 1 ||
            !Number.isSafeInteger(query.limit) ||
            query.limit < 1 ||
            query.limit > 50 ||
            !Number.isSafeInteger(
                (query.page - 1) * query.limit,
            )
        ) {
            throw new AppError(
                "Invalid settlement review pagination",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const session = await mongoose.startSession();

        try {
            return await session.withTransaction(
                async () =>
                    this.findDetailsWithinTransaction(
                        liveSessionId.toLowerCase(),

                        query,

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
    // RETRIEVE CONSISTENT REVIEW SNAPSHOT
    // ============================================

    private async findDetailsWithinTransaction(
        liveSessionId: string,

        query: LiveSessionSettlementReviewQuery,

        session: ClientSession,
    ): Promise<LiveSessionSettlementReviewDetails | null> {
        // ============================================
        // FIND LIVE SESSION
        // ============================================

        const liveSessionDocument =
            await LiveSessionModel.findById(
                liveSessionId,
            )
                .session(session)
                .exec();

        if (!liveSessionDocument) {
            return null;
        }

        const liveSession =
            LiveSessionPersistenceMapper.toDomain(
                liveSessionDocument,
            );

        // ============================================
        // RETRIEVE HOST ATTENDANCE
        // ============================================

        const hostAttendance =
            await this.findHostAttendance(
                liveSessionId,

                liveSession.teacherId,

                session,
            );

        // ============================================
        // RETRIEVE PAGINATED BOOKINGS
        // ============================================

        const bookingFilter = {
            liveSessionId: liveSessionDocument._id,
        };

        const totalBookings =
            await LiveSessionBookingModel.countDocuments(
                bookingFilter,
            )
                .session(session)
                .exec();

        const bookingDocuments =
            await LiveSessionBookingModel.find(
                bookingFilter,
            )
                .sort({
                    createdAt: -1,

                    _id: -1,
                })
                .skip(
                    (query.page - 1) * query.limit,
                )
                .limit(query.limit)
                .session(session)
                .exec();

        const bookings = bookingDocuments.map(
            (document) =>
                LiveSessionBookingPersistenceMapper.toDomain(
                    document,
                ),
        );

        // ============================================
        // COLLECT USER IDENTITIES
        // ============================================

        const learnerIds = [
            ...new Set(
                bookings.map(
                    (booking) => booking.userId,
                ),
            ),
        ];

        const userIds = [
            ...new Set([
                liveSession.teacherId,

                ...learnerIds,
            ]),
        ];

        // ============================================
        // RETRIEVE USER DISPLAY NAMES
        // ============================================

        const users = await UserModel.find({
            _id: {
                $in: userIds,
            },
        })
            .select("_id firstName lastName")
            .session(session)
            .exec();

        const userNamesById = new Map(
            users.map((user) => [
                String(user._id),

                [
                    user.firstName,
                    user.lastName,
                ]
                    .filter(Boolean)
                    .join(" ")
                    .trim(),
            ]),
        );

        const teacherName =
            userNamesById.get(
                liveSession.teacherId,
            ) || null;

        // ============================================
        // RETRIEVE LEARNER ATTENDANCE
        // ============================================

        const learnerAttendanceDocuments =
            await LiveSessionAttendanceModel.find({
                liveSessionId: liveSessionDocument._id,

                userId: {
                    $in: learnerIds,
                },

                isHost: false,
            })
                .session(session)
                .exec();

        const attendanceByUserId = new Map(
            learnerAttendanceDocuments.map(
                (document) => [
                    document.userId.toString(),

                    LiveSessionAttendancePersistenceMapper.toDomain(
                        document,
                    ),
                ],
            ),
        );

        // ============================================
        // COLLECT PAYMENT IDENTITIES
        // ============================================

        const paymentIds = [
            ...new Set(
                bookings
                    .map(
                        (booking) => booking.paymentId,
                    )
                    .filter(
                        (paymentId): paymentId is string =>
                            typeof paymentId === "string" &&
                            mongoose.isObjectIdOrHexString(
                                paymentId,
                            ),
                    ),
            ),
        ];

        // ============================================
        // RETRIEVE ASSOCIATED PAYMENTS
        // ============================================

        const paymentDocuments =
            await PaymentModel.find({
                _id: {
                    $in: paymentIds,
                },

                sourceType:
                    RevenueSourceType.LIVE_CLASS,

                sourceId:
                    liveSessionDocument._id,

                liveSessionId:
                    liveSessionDocument._id,
            })
                .session(session)
                .exec();

        const paymentsById = new Map<
            string,
            LiveSessionPayment
        >();

        for (const document of paymentDocuments) {
            try {
                const payment =
                    PaymentPersistenceMapper.toDomain(
                        document,
                    );

                if (
                    payment.sourceType ===
                    RevenueSourceType.LIVE_CLASS &&
                    payment.paymentId
                ) {
                    paymentsById.set(
                        payment.paymentId,

                        payment,
                    );
                }
            } catch {
                // Invalid payment source records must not
                // prevent inspection of other bookings.
                // They will be represented as unavailable.
            }
        }

        // ============================================
        // RETRIEVE ASSOCIATED TEACHER EARNINGS
        // ============================================

        const earningDocuments =
            await TeacherEarningModel.find({
                paymentId: {
                    $in: paymentIds,
                },

                sourceType:
                    RevenueSourceType.LIVE_CLASS,

                sourceId:
                    liveSessionDocument._id,

                teacherId:
                    liveSessionDocument.teacherId,
            })
                .session(session)
                .exec();

        const earningsByPaymentId = new Map(
            earningDocuments.map(
                (document) => [
                    document.paymentId.toString(),

                    TeacherEarningPersistenceMapper.toDomain(
                        document,
                    ),
                ],
            ),
        );

        // ============================================
        // RETRIEVE ASSOCIATED REFUNDS
        // ============================================

        const refundDocuments =
            await RefundModel.find({
                paymentId: {
                    $in: paymentIds,
                },
            })
                .sort({
                    requestedAt: -1,

                    _id: -1,
                })
                .session(session)
                .exec();

        const refunds = refundDocuments.map(
            (document) =>
                RefundPersistenceMapper.toDomain(
                    document,
                ),
        );

        // ============================================
        // COMBINE INDIVIDUAL BOOKING DETAILS
        // ============================================

        const reviewBookings:
            LiveSessionSettlementReviewBooking[] =
            bookings.map((booking) => {
                const candidatePayment =
                    booking.paymentId
                        ? paymentsById.get(
                            booking.paymentId,
                        )
                        : undefined;

                // Verify the payment belongs to the
                // correct learner and reservation attempt.

                const payment =
                    candidatePayment &&
                        candidatePayment.userId ===
                        booking.userId &&
                        candidatePayment.bookingId ===
                        booking.bookingId &&
                        candidatePayment.reservationAttemptId ===
                        booking.reservationAttemptId
                        ? candidatePayment
                        : null;

                const candidateEarning =
                    booking.paymentId
                        ? earningsByPaymentId.get(
                            booking.paymentId,
                        )
                        : undefined;

                const earning =
                    candidateEarning &&
                        candidateEarning.learnerId ===
                        booking.userId
                        ? candidateEarning
                        : null;

                const bookingRefunds = refunds.filter(
                    (refund) =>
                        refund.paymentId ===
                        booking.paymentId &&
                        refund.userId ===
                        booking.userId,
                );

                return {
                    booking,

                    learnerName:
                        userNamesById.get(
                            booking.userId,
                        ) || null,

                    attendance:
                        attendanceByUserId.get(
                            booking.userId,
                        ) ?? null,

                    payment,

                    earning,

                    refunds: bookingRefunds,
                };
            });

        // ============================================
        // RETURN COMPLETE REVIEW DETAILS
        // ============================================

        return {
            liveSession,

            teacherName,

            hostAttendance,

            bookings: reviewBookings,

            totalBookings,
        };
    }

    // ============================================
    // RETRIEVE HOST ATTENDANCE AND INTERVALS
    // ============================================

    private async findHostAttendance(
        liveSessionId: string,

        teacherId: string,

        session: ClientSession,
    ): Promise<LiveSessionSettlementReviewHostAttendance | null> {
        const attendanceDocument =
            await LiveSessionAttendanceModel.findOne({
                liveSessionId,

                userId: teacherId,

                isHost: true,
            })
                .session(session)
                .exec();

        if (!attendanceDocument) {
            return null;
        }

        const intervalFilter = {
            attendanceId: attendanceDocument._id,
        };

        const totalIntervals =
            await AttendanceIntervalModel.countDocuments(
                intervalFilter,
            )
                .session(session)
                .exec();

        const openIntervals =
            await AttendanceIntervalModel.countDocuments({
                ...intervalFilter,

                leftAt: null,
            })
                .session(session)
                .exec();

        const intervalDocuments =
            await AttendanceIntervalModel.find(
                intervalFilter,
            )
                .sort({
                    joinedAt: -1,

                    _id: -1,
                })
                .limit(
                    MongoLiveSessionSettlementReviewRepository
                        .MAX_HOST_INTERVALS,
                )
                .session(session)
                .exec();

        // Retrieve the latest intervals and return
        // them in chronological order.

        const intervals = intervalDocuments
            .reverse()
            .map((document) =>
                AttendanceIntervalPersistenceMapper.toDomain(
                    document,
                ),
            );

        return {
            attendance:
                LiveSessionAttendancePersistenceMapper.toDomain(
                    attendanceDocument,
                ),

            intervals,

            totalIntervals,

            openIntervals,
        };
    }
}