import mongoose, { ClientSession } from "mongoose";

import {
    ILiveSessionSettlementTransaction,
    LiveSessionSettlementInput,
    LiveSessionSettlementResult,
    LiveSessionSettlementOutcome,
} from "../../application/interfaces/services/ILiveSessionSettlementTransaction";
import {
    ILiveSessionSettlementApprovalTransaction,
    LiveSessionSettlementApprovalInput,
    LiveSessionSettlementApprovalResult,
} from "../../application/interfaces/services/ILiveSessionSettlementApprovalTransaction";
import { IMongoTeacherEarningTransaction } from "./IMongoTeacherEarningTransaction";
import { LiveSessionCompletionPolicy } from "../../domain/policies/LiveSessionCompletionPolicy";
import { LiveSessionAttendancePolicy } from "../../domain/policies/LiveSessionAttendancePolicy";
import { LiveSessionPolicy } from "../../domain/policies/LiveSessionPolicy";
import { PaymentStatus } from "../../domain/entities/Payment";
import { LiveSessionStatus } from "../../shared/enums/LiveSessionStatus";
import { LiveSessionCompletionStatus } from "../../shared/enums/LiveSessionCompletionStatus";
import { LiveSessionBookingStatus } from "../../shared/enums/LiveSessionBookingStatus";
import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";
import { EarningStatus } from "../../shared/enums/EarningStatus";
import { UserRole } from "../../shared/enums/UserRole";
import { UserStatus } from "../../shared/enums/UserStatus";
import {
    LiveSessionModel,
    LiveSessionDocument,
} from "../database/models/LiveSessionModel";
import { UserModel } from "../database/models/UserModel";
import { LiveSessionAttendanceModel } from "../database/models/LiveSessionAttendanceModel";
import { AttendanceIntervalModel } from "../database/models/AttendanceIntervalModel";
import { LiveSessionBookingModel } from "../database/models/LiveSessionBookingModel";
import { TeacherEarningModel } from "../database/models/TeacherEarningModel";
import { PaymentModel } from "../database/models/PaymentModel";
import { RefundModel } from "../database/models/RefundModel";
import { LiveSessionPersistenceMapper } from "../mappers/LiveSessionPersistenceMapper";
import { LiveSessionAttendancePersistenceMapper } from "../mappers/LiveSessionAttendancePersistenceMapper";
import { AppError } from "../../shared/errors/AppError";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoLiveSessionSettlementTransaction
    implements ILiveSessionSettlementTransaction, ILiveSessionSettlementApprovalTransaction {
    constructor(
        private readonly _teacherEarningTransaction: IMongoTeacherEarningTransaction,
    ) { }

    // ============================================
    // EXECUTE AUTOMATIC LIVE SESSION SETTLEMENT
    // ============================================

    async execute(input: LiveSessionSettlementInput): Promise<LiveSessionSettlementResult> {
        if (!mongoose.isObjectIdOrHexString(input.liveSessionId)) {
            throw new AppError("Invalid live session identity", HttpStatusCode.BAD_REQUEST);
        }

        const normalizedInput: LiveSessionSettlementInput = {
            liveSessionId: input.liveSessionId.toLowerCase(),
        };

        const session = await mongoose.startSession();

        try {
            return await session.withTransaction(
                async () => this.settleWithinTransaction(normalizedInput, session),
                {
                    readConcern: { level: "snapshot" },
                    writeConcern: { w: "majority" },
                    readPreference: "primary",
                },
            );
        } finally {
            await session.endSession();
        }
    }

    // ============================================
    // EXECUTE ADMIN SETTLEMENT APPROVAL
    // ============================================

    async approve(
        input: LiveSessionSettlementApprovalInput,
    ): Promise<LiveSessionSettlementApprovalResult> {
        if (
            !mongoose.isObjectIdOrHexString(input.liveSessionId) ||
            !mongoose.isObjectIdOrHexString(input.adminId)
        ) {
            throw new AppError(
                "Invalid settlement approval identity",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            typeof input.reason !== "string" ||
            !input.reason.trim() ||
            input.reason.trim().length > 1000
        ) {
            throw new AppError(
                "A valid settlement approval reason is required",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (!this.isValidDate(input.expectedUpdatedAt)) {
            throw new AppError(
                "Invalid settlement review version",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const normalizedInput: LiveSessionSettlementApprovalInput = {
            liveSessionId: input.liveSessionId.toLowerCase(),
            adminId: input.adminId.toLowerCase(),
            reason: input.reason.trim(),
            expectedUpdatedAt: new Date(input.expectedUpdatedAt.getTime()),
        };

        const session = await mongoose.startSession();

        try {
            return await session.withTransaction(
                async () => this.approveWithinTransaction(normalizedInput, session),
                {
                    readConcern: { level: "snapshot" },
                    writeConcern: { w: "majority" },
                    readPreference: "primary",
                },
            );
        } finally {
            await session.endSession();
        }
    }

    // ============================================
    // ADMIN APPROVAL WITHIN DATABASE TRANSACTION
    // ============================================

    private async approveWithinTransaction(
        input: LiveSessionSettlementApprovalInput,
        session: ClientSession,
    ): Promise<LiveSessionSettlementApprovalResult> {
        // ============================================
        // VERIFY CURRENT ADMINISTRATOR STATUS
        // ============================================

        const activeAdmin = await UserModel.exists({
            _id: input.adminId,
            role: UserRole.ADMIN,
            status: UserStatus.ACTIVE,
        }).session(session);

        if (!activeAdmin) {
            throw new AppError(
                "Only an active administrator can approve settlements",
                HttpStatusCode.FORBIDDEN,
            );
        }

        // ============================================
        // FIND LIVE SESSION
        // ============================================

        const liveSession = await LiveSessionModel.findById(input.liveSessionId).session(session);

        if (!liveSession) {
            throw new AppError("Live session not found", HttpStatusCode.NOT_FOUND);
        }

        // ============================================
        // VALIDATE SESSION LIFECYCLE
        // ============================================

        if (liveSession.status !== LiveSessionStatus.COMPLETED) {
            throw new AppError(
                "Only completed live sessions can be approved",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // PREVENT DUPLICATE ADMIN APPROVAL
        // ============================================

        if (liveSession.earningsReleasedAt != null) {
            const isIdenticalApproval =
                liveSession.completionStatus === LiveSessionCompletionStatus.VALIDATED &&
                liveSession.completionReviewedBy?.toString() === input.adminId &&
                liveSession.completionReviewReason === input.reason &&
                this.isValidDate(liveSession.completionReviewedAt) &&
                this.isValidDate(liveSession.completionValidatedAt) &&
                this.isValidDate(liveSession.earningsReleasedAt);

            if (!isIdenticalApproval) {
                throw new AppError(
                    "Live session has already been settled or has an inconsistent settlement state",
                    HttpStatusCode.CONFLICT,
                );
            }

            return {
                liveSession: LiveSessionPersistenceMapper.toDomain(liveSession),
                outcome: "already_approved",
                releasedBookingCount: 0,
                releasedAmount: 0,
            };
        }

        // ============================================
        // VALIDATE ADMIN REVIEW ELIGIBILITY
        // ============================================

        if (liveSession.completionStatus !== LiveSessionCompletionStatus.REVIEW_REQUIRED) {
            throw new AppError(
                "Live session is not awaiting administrative review",
                HttpStatusCode.CONFLICT,
            );
        }

        if (
            liveSession.completionReviewedBy != null ||
            liveSession.completionReviewedAt != null ||
            liveSession.completionReviewReason != null ||
            liveSession.completionValidatedAt != null
        ) {
            throw new AppError(
                "Live session already contains administrative review or validation information",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // REQUIRE TEACHER EARNINGS RELEASE REQUEST
        // ============================================

        const requestReason =
            liveSession.earningsReleaseRequestReason;

        const requestedAt =
            liveSession.earningsReleaseRequestedAt;

        if (
            typeof requestReason !== "string" ||
            requestReason.trim().length < 10 ||
            requestReason.trim().length > 1000 ||
            !this.isValidDate(requestedAt)
        ) {
            throw new AppError(
                "The teacher must submit a valid earnings release request before administrative approval",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // VALIDATE RELEASE REQUEST TIMESTAMP
        // ============================================

        if (
            !this.isValidDate(liveSession.endedAt) ||
            requestedAt.getTime() <
            liveSession.endedAt.getTime() ||
            requestedAt.getTime() > Date.now()
        ) {
            throw new AppError(
                "Invalid earnings release request timestamp",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // VALIDATE REVIEW VERSION
        // ============================================

        if (
            !this.isValidDate(liveSession.updatedAt) ||
            liveSession.updatedAt.getTime() !== input.expectedUpdatedAt.getTime()
        ) {
            throw new AppError(
                "Live session review information has changed. Refresh and review the session again.",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // VALIDATE LIFECYCLE TIMESTAMPS
        // ============================================

        if (
            !this.isValidDate(liveSession.startedAt) ||
            !this.isValidDate(liveSession.endedAt) ||
            liveSession.endedAt.getTime() < liveSession.startedAt.getTime() ||
            liveSession.endedAt.getTime() > Date.now()
        ) {
            throw new AppError(
                "Invalid live session lifecycle timestamps",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // VALIDATE OUTSTANDING RESERVATIONS
        // ============================================

        if (liveSession.reservedSeats !== 0) {
            throw new AppError(
                "Outstanding seat reservations must be resolved before settlement approval",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // EXECUTE SHARED FINANCIAL SETTLEMENT
        // ============================================

        const result = await this.releaseValidatedEarnings(
            liveSession,
            undefined,
            session,
            input,
        );

        return {
            liveSession: result.liveSession,
            outcome: "approved",
            releasedBookingCount: result.releasedBookingCount,
            releasedAmount: result.releasedAmount,
        };
    }

    // ============================================
    // AUTOMATIC SETTLEMENT WITHIN TRANSACTION
    // ============================================

    private async settleWithinTransaction(
        input: LiveSessionSettlementInput,
        session: ClientSession,
    ): Promise<LiveSessionSettlementResult> {
        // ============================================
        // FIND LIVE SESSION
        // ============================================

        const liveSession = await LiveSessionModel.findById(input.liveSessionId).session(session);

        if (!liveSession) {
            throw new AppError("Live session not found", HttpStatusCode.NOT_FOUND);
        }

        // ============================================
        // VALIDATE SESSION COMPLETION STATUS
        // ============================================

        if (liveSession.status !== LiveSessionStatus.COMPLETED) {
            return this.buildResult(liveSession, "not_completed");
        }

        // ============================================
        // PREVENT DUPLICATE AUTOMATIC SETTLEMENT
        // ============================================

        if (liveSession.earningsReleasedAt) {
            if (
                liveSession.completionStatus !== LiveSessionCompletionStatus.VALIDATED ||
                !this.isValidDate(liveSession.earningsReleasedAt) ||
                !this.isValidDate(liveSession.completionValidatedAt)
            ) {
                throw new AppError(
                    "Inconsistent live session settlement state",
                    HttpStatusCode.CONFLICT,
                );
            }

            return this.buildResult(liveSession, "already_settled");
        }

        // ============================================
        // PRESERVE ADMIN REVIEW DECISIONS
        // ============================================

        if (
            liveSession.completionStatus === LiveSessionCompletionStatus.REVIEW_REQUIRED ||
            liveSession.completionStatus === LiveSessionCompletionStatus.REJECTED
        ) {
            return this.buildResult(liveSession, "review_required");
        }

        if (liveSession.completionStatus !== LiveSessionCompletionStatus.NOT_EVALUATED) {
            throw new AppError(
                "Unexpected session completion evaluation state",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // VALIDATE SESSION TIMESTAMPS
        // ============================================

        if (
            !this.isValidDate(liveSession.startedAt) ||
            !this.isValidDate(liveSession.endedAt) ||
            liveSession.endedAt.getTime() < liveSession.startedAt.getTime() ||
            liveSession.endedAt.getTime() > Date.now()
        ) {
            return this.markReviewRequired(
                liveSession,
                "Invalid live session lifecycle timestamps",
                session,
            );
        }

        const domainSession = LiveSessionPersistenceMapper.toDomain(liveSession);

        // ============================================
        // FIND HOST ATTENDANCE
        // ============================================

        const hostAttendance = await LiveSessionAttendanceModel.findOne({
            liveSessionId: liveSession._id,
            userId: liveSession.teacherId,
            isHost: true,
        }).session(session);

        if (!hostAttendance) {
            return this.markReviewRequired(
                liveSession,
                "Teacher attendance record not found",
                session,
            );
        }

        // ============================================
        // RETRIEVE HOST ATTENDANCE INTERVALS
        // ============================================

        const intervals = await AttendanceIntervalModel.find({
            attendanceId: hostAttendance._id,
        })
            .sort({ joinedAt: 1 })
            .session(session);

        if (intervals.length === 0) {
            return this.markReviewRequired(
                liveSession,
                "Teacher attendance intervals not found",
                session,
            );
        }

        // ============================================
        // CHECK UNFINALIZED ATTENDANCE
        // ============================================

        const hasOpenIntervals = intervals.some((interval) => interval.leftAt == null);

        if (hasOpenIntervals) {
            return this.buildResult(liveSession, "attendance_pending");
        }

        // ============================================
        // VALIDATE ATTENDANCE INTERVALS
        // ============================================

        let firstJoinedAt = Number.POSITIVE_INFINITY;
        let lastLeftAt = Number.NEGATIVE_INFINITY;

        for (const interval of intervals) {
            if (!this.isValidDate(interval.joinedAt) || !this.isValidDate(interval.leftAt)) {
                return this.markReviewRequired(
                    liveSession,
                    "Invalid teacher attendance interval",
                    session,
                );
            }

            const joinedAt = interval.joinedAt.getTime();
            const leftAt = interval.leftAt.getTime();

            if (
                joinedAt < liveSession.startedAt.getTime() ||
                leftAt > liveSession.endedAt.getTime() ||
                leftAt < joinedAt
            ) {
                return this.markReviewRequired(
                    liveSession,
                    "Attendance interval falls outside the session lifecycle",
                    session,
                );
            }

            const expectedDuration = LiveSessionAttendancePolicy.calculateIntervalDuration(
                interval.joinedAt,
                interval.leftAt,
            );

            if (interval.durationSeconds !== expectedDuration) {
                return this.markReviewRequired(
                    liveSession,
                    "Attendance interval duration is inconsistent",
                    session,
                );
            }

            firstJoinedAt = Math.min(firstJoinedAt, joinedAt);
            lastLeftAt = Math.max(lastLeftAt, leftAt);
        }

        // ============================================
        // RECALCULATE ACTUAL TEACHER ATTENDANCE
        // ============================================

        const actualAttendanceSeconds = LiveSessionAttendancePolicy.calculateTotalDuration(intervals);

        // ============================================
        // VERIFY ATTENDANCE SUMMARY
        // ============================================

        if (
            !this.isValidDate(hostAttendance.firstJoinedAt) ||
            !this.isValidDate(hostAttendance.lastLeftAt) ||
            hostAttendance.firstJoinedAt.getTime() !== firstJoinedAt ||
            hostAttendance.lastLeftAt.getTime() !== lastLeftAt ||
            hostAttendance.totalDurationSeconds !== actualAttendanceSeconds
        ) {
            return this.markReviewRequired(
                liveSession,
                "Teacher attendance summary does not match recorded intervals",
                session,
            );
        }

        // ============================================
        // EVALUATE SESSION COMPLETION
        // ============================================

        const domainAttendance = LiveSessionAttendancePersistenceMapper.toDomain(hostAttendance);
        const evaluation = LiveSessionCompletionPolicy.evaluate(domainSession, domainAttendance);

        if (evaluation.status !== LiveSessionCompletionStatus.VALIDATED) {
            return this.markReviewRequired(liveSession, evaluation.reason, session);
        }

        // ============================================
        // EXECUTE SHARED FINANCIAL SETTLEMENT
        // ============================================

        return this.releaseValidatedEarnings(liveSession, evaluation.reason, session);
    }

    // ============================================
    // SHARED FINANCIAL SETTLEMENT
    // ============================================

    private async releaseValidatedEarnings(
        liveSession: LiveSessionDocument,
        automaticCompletionReason: string | undefined,
        session: ClientSession,
        approval?: LiveSessionSettlementApprovalInput,
    ): Promise<LiveSessionSettlementResult> {
        // ============================================
        // VALIDATE TRANSACTION CONTEXT
        // ============================================

        if (!session.inTransaction()) {
            throw new Error("An active settlement transaction is required");
        }

        if (
            !this.isValidDate(liveSession.startedAt) ||
            !this.isValidDate(liveSession.endedAt) ||
            liveSession.endedAt.getTime() < liveSession.startedAt.getTime() ||
            liveSession.endedAt.getTime() > Date.now()
        ) {
            throw new AppError(
                "Invalid settlement lifecycle timestamps",
                HttpStatusCode.CONFLICT,
            );
        }

        const endedAt = liveSession.endedAt;

        // ============================================
        // VALIDATE SESSION SEAT COUNTERS
        // ============================================

        LiveSessionPolicy.validateSeatCounters(
            liveSession.maxParticipants,
            liveSession.reservedSeats,
            liveSession.confirmedSeats,
        );

        // ============================================
        // FIND ALL CONFIRMED PAID BOOKINGS
        // ============================================

        const bookings = await LiveSessionBookingModel.find({
            liveSessionId: liveSession._id,
            status: LiveSessionBookingStatus.CONFIRMED,
        })
            .sort({ _id: 1 })
            .session(session);

        if (bookings.length !== liveSession.confirmedSeats) {
            throw new AppError(
                "Confirmed session booking counters are inconsistent",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // VALIDATE BOOKING PAYMENT REFERENCES
        // ============================================

        const bookingPaymentIds = new Set<string>();

        for (const booking of bookings) {
            if (
                !booking.paymentId ||
                !this.isValidDate(booking.bookedAt) ||
                booking.cancelledAt ||
                booking.refundedAt ||
                booking.userId.toString() === liveSession.teacherId.toString() ||
                !Number.isSafeInteger(booking.amount) ||
                booking.amount <= 0 ||
                booking.currency !== "INR"
            ) {
                throw new AppError(
                    "Invalid confirmed live session booking",
                    HttpStatusCode.CONFLICT,
                );
            }

            const paymentId = booking.paymentId.toString();

            if (bookingPaymentIds.has(paymentId)) {
                throw new AppError(
                    "Duplicate payment reference detected in live session bookings",
                    HttpStatusCode.CONFLICT,
                );
            }

            bookingPaymentIds.add(paymentId);
        }

        // ============================================
        // FIND UNREVERSED SESSION EARNINGS
        // ============================================

        const earnings = await TeacherEarningModel.find({
            sourceType: RevenueSourceType.LIVE_CLASS,
            sourceId: liveSession._id,
            status: {
                $in: [EarningStatus.PENDING, EarningStatus.AVAILABLE],
            },
        }).session(session);

        if (earnings.length !== bookings.length) {
            throw new AppError(
                "Live session earnings do not match confirmed bookings",
                HttpStatusCode.CONFLICT,
            );
        }

        const earningsByPaymentId = new Map(
            earnings.map((earning) => [earning.paymentId.toString(), earning]),
        );

        for (const earning of earnings) {
            if (
                !bookingPaymentIds.has(earning.paymentId.toString()) ||
                earning.teacherId.toString() !== liveSession.teacherId.toString()
            ) {
                throw new AppError(
                    "Unmatched live session earnings detected",
                    HttpStatusCode.CONFLICT,
                );
            }
        }

        // ============================================
        // RELEASE EARNINGS FOR EACH PAID BOOKING
        // ============================================

        let releasedBookingCount = 0;
        let releasedAmount = 0;

        for (const booking of bookings) {
            // ==========================================
            // VALIDATE ASSOCIATED PAYMENT
            // ==========================================

            const payment = await PaymentModel.findOne({
                _id: booking.paymentId,
                userId: booking.userId,
                sourceType: RevenueSourceType.LIVE_CLASS,
                sourceId: liveSession._id,
                liveSessionId: liveSession._id,
                bookingId: booking._id,
                reservationAttemptId: booking.reservationAttemptId,
            }).session(session);

            if (
                !payment ||
                payment.status !== PaymentStatus.PAID ||
                !this.isValidDate(payment.paidAt) ||
                payment.paidAt.getTime() > endedAt.getTime() ||
                !payment.razorpayPaymentId ||
                payment.amount !== booking.amount ||
                payment.currency !== booking.currency ||
                payment.currency !== "INR"
            ) {
                throw new AppError(
                    "Invalid payment for confirmed live session booking",
                    HttpStatusCode.CONFLICT,
                );
            }

            const paymentId = payment._id.toString();

            // ==========================================
            // PREVENT SETTLEMENT OF REFUNDED PAYMENTS
            // ==========================================

            const existingRefund = await RefundModel.exists({
                paymentId: payment._id,
            }).session(session);

            if (existingRefund) {
                throw new AppError(
                    "Confirmed booking has an existing refund record",
                    HttpStatusCode.CONFLICT,
                );
            }

            // ==========================================
            // VALIDATE MATCHING TEACHER EARNING
            // ==========================================

            const earning = earningsByPaymentId.get(paymentId);

            if (!earning) {
                throw new AppError(
                    "Teacher earning not found for confirmed booking",
                    HttpStatusCode.CONFLICT,
                );
            }

            const wasPending = earning.status === EarningStatus.PENDING;
            const teacherAmount = earning.teacherAmount;

            // ==========================================
            // RELEASE PENDING TEACHER EARNING
            // ==========================================

            await this._teacherEarningTransaction.releasePending(
                {
                    paymentId,
                    sourceType: RevenueSourceType.LIVE_CLASS,
                    sourceId: liveSession._id.toString(),
                    teacherId: liveSession.teacherId.toString(),
                    learnerId: booking.userId.toString(),
                    grossAmount: payment.amount,
                    currency: payment.currency,
                },
                session,
            );

            // Count only earnings newly released by
            // the current transaction.

            if (wasPending) {
                releasedBookingCount += 1;
                releasedAmount += teacherAmount;

                if (!Number.isSafeInteger(releasedAmount)) {
                    throw new AppError(
                        "Invalid total released earning amount",
                        HttpStatusCode.CONFLICT,
                    );
                }
            }
        }

        // ============================================
        // MARK SESSION COMPLETION VALIDATED
        // ============================================

        const now = new Date();

        liveSession.completionStatus = LiveSessionCompletionStatus.VALIDATED;

        // ============================================
        // RECORD AUTOMATIC OR ADMIN DECISION
        // ============================================

        if (approval) {
            // Preserve the original automatic
            // completion evaluation reason.

            liveSession.completionReviewedBy = new mongoose.Types.ObjectId(approval.adminId);
            liveSession.completionReviewedAt = now;
            liveSession.completionReviewReason = approval.reason;
        } else {
            liveSession.completionReason = automaticCompletionReason;
        }

        liveSession.completionValidatedAt = now;

        // ============================================
        // MARK FINANCIAL SETTLEMENT COMPLETED
        // ============================================

        liveSession.earningsReleasedAt = now;

        // ============================================
        // CLEAN UP SETTLEMENT RECOVERY METADATA
        // ============================================

        liveSession.settlementRetryAfter = undefined;
        liveSession.settlementRetryClaimId = undefined;
        liveSession.settlementLastError = undefined;

        // Preserve retry count and last attempt
        // timestamp for diagnostics.

        await liveSession.save({ session });

        // ============================================
        // RETURN SUCCESSFUL SETTLEMENT RESULT
        // ============================================

        return this.buildResult(
            liveSession,
            "settled",
            releasedBookingCount,
            releasedAmount,
        );
    }

    // ============================================
    // MARK COMPLETION AS REVIEW REQUIRED
    // ============================================

    private async markReviewRequired(
        liveSession: LiveSessionDocument,
        reason: string,
        session: ClientSession,
    ): Promise<LiveSessionSettlementResult> {
        const updatedSession = await LiveSessionModel.findOneAndUpdate(
            {
                _id: liveSession._id,
                status: LiveSessionStatus.COMPLETED,
                completionStatus: LiveSessionCompletionStatus.NOT_EVALUATED,
                earningsReleasedAt: null,
            },
            {
                $set: {
                    completionStatus: LiveSessionCompletionStatus.REVIEW_REQUIRED,
                    completionReason: reason,
                },
                $unset: {
                    settlementRetryAfter: 1,
                    settlementRetryClaimId: 1,
                },
            },
            {
                returnDocument: "after",
                runValidators: true,
                session,
            },
        );

        if (!updatedSession) {
            throw new AppError(
                "Unable to update session completion review state",
                HttpStatusCode.CONFLICT,
            );
        }

        return this.buildResult(updatedSession, "review_required");
    }

    // ============================================
    // BUILD SETTLEMENT RESULT
    // ============================================

    private buildResult(
        liveSession: LiveSessionDocument,
        outcome: LiveSessionSettlementOutcome,
        releasedBookingCount = 0,
        releasedAmount = 0,
    ): LiveSessionSettlementResult {
        return {
            liveSession: LiveSessionPersistenceMapper.toDomain(liveSession),
            outcome,
            releasedBookingCount,
            releasedAmount,
        };
    }

    // ============================================
    // VALIDATE DATE
    // ============================================

    private isValidDate(value: unknown): value is Date {
        return value instanceof Date && Number.isFinite(value.getTime());
    }
}