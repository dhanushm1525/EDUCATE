import { LiveSession } from "../entities/LiveSession";

import { LiveSessionBooking } from "../entities/LiveSessionBooking";

import { LiveSessionStatus } from "../../shared/enums/LiveSessionStatus";

import { LiveSessionBookingStatus } from "../../shared/enums/LiveSessionBookingStatus";

export class LiveSessionAccessPolicy {
    static isHost(
        session: LiveSession,
        userId: string,
    ): boolean {
        return (
            Boolean(userId) &&
            session.teacherId === userId
        );
    }

    static canPrepareRoom(
        session: LiveSession,
        userId: string,
        now: Date = new Date(),
    ): boolean {
        if (!this.isHost(session, userId)) {
            return false;
        }

        if (
            session.status !==
            LiveSessionStatus.SCHEDULED
        ) {
            return false;
        }

        const startTime = session.scheduledStartAt.getTime();

        const endTime = session.scheduledEndAt.getTime();

        const currentTime = now.getTime();

        if (
            !Number.isFinite(startTime) ||
            !Number.isFinite(endTime) ||
            !Number.isFinite(currentTime)
        ) {
            return false;
        }

        const preparationTime =
            startTime - 10 * 60 * 1000;

        return (
            currentTime >= preparationTime &&
            currentTime < endTime
        );
    }

    static canJoinAsHost(
        session: LiveSession,
        userId: string,
    ): boolean {
        return (
            this.isHost(session, userId) &&
            session.status === LiveSessionStatus.LIVE
        );
    }

    static canJoinAsLearner(
        session: LiveSession,
        userId: string,
        booking?: LiveSessionBooking | null,
    ): boolean {
        if (!userId || !session.liveSessionId) {
            return false;
        }

        if (this.isHost(session, userId)) {
            return false;
        }

        if (session.status !== LiveSessionStatus.LIVE) {
            return false;
        }

        if (!booking) {
            return false;
        }

        return (
            booking.userId === userId &&
            booking.liveSessionId === session.liveSessionId &&
            booking.status ===
            LiveSessionBookingStatus.CONFIRMED &&
            Boolean(booking.paymentId)
        );
    }
}