import { LiveSession } from "../entities/LiveSession";

import { LiveSessionBooking } from "../entities/LiveSessionBooking";

import { LiveSessionStatus } from "../../shared/enums/LiveSessionStatus";

import { LiveSessionBookingStatus } from "../../shared/enums/LiveSessionBookingStatus";

export class LiveSessionCancellationPolicy {
    static readonly LEARNER_CANCELLATION_HOURS = 24;

    static validateReason(reason: string): void {
        const value = reason.trim();

        if (
            value.length < 1 ||
            value.length > 500
        ) {
            throw new Error(
                "Cancellation reason must contain between 1 and 500 characters",
            );
        }
    }

    static getLearnerCancellationDeadline(
        scheduledStartAt: Date,
    ): Date {
        const startTime = scheduledStartAt.getTime();

        if (!Number.isFinite(startTime)) {
            throw new Error(
                "Invalid scheduled start time",
            );
        }

        const cancellationWindowMs =
            this.LEARNER_CANCELLATION_HOURS *
            60 *
            60 *
            1000;

        const deadline = new Date(
            startTime - cancellationWindowMs,
        );

        if (!Number.isFinite(deadline.getTime())) {
            throw new Error(
                "Invalid cancellation deadline",
            );
        }

        return deadline;
    }

    static canLearnerCancel(
        session: LiveSession,
        booking: LiveSessionBooking,
        userId: string,
        now: Date = new Date(),
    ): boolean {
        if (!userId || !session.liveSessionId) {
            return false;
        }

        if (
            booking.userId !== userId ||
            booking.liveSessionId !== session.liveSessionId
        ) {
            return false;
        }

        if (
            session.status !==
            LiveSessionStatus.SCHEDULED
        ) {
            return false;
        }

        if (
            booking.status !==
            LiveSessionBookingStatus.CONFIRMED ||
            !booking.paymentId
        ) {
            return false;
        }

        if (!Number.isFinite(now.getTime())) {
            return false;
        }

        const deadline =
            this.getLearnerCancellationDeadline(
                session.scheduledStartAt,
            );

        return now.getTime() <= deadline.getTime();
    }

    static canTeacherCancel(
        session: LiveSession,
        teacherId: string,
    ): boolean {
        if (
            !teacherId ||
            session.teacherId !== teacherId
        ) {
            return false;
        }

        return (
            session.status === LiveSessionStatus.DRAFT ||
            session.status === LiveSessionStatus.SCHEDULED ||
            session.status === LiveSessionStatus.LIVE
        );
    }

    static requiresRefund(
        booking: LiveSessionBooking,
    ): boolean {
        return (
            booking.status ===
            LiveSessionBookingStatus.CONFIRMED &&
            Boolean(booking.paymentId)
        );
    }

    static calculateFullRefundAmount(
        booking: LiveSessionBooking,
    ): number {
        if (
            !Number.isSafeInteger(booking.amount) ||
            booking.amount <= 0 ||
            booking.currency !== "INR"
        ) {
            throw new Error("Invalid booking refund amount");
        }

        return booking.amount;
    }
}