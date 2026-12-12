import { LiveSession } from "../entities/LiveSession";

import { LiveSessionBooking } from "../entities/LiveSessionBooking";

import { LiveSessionStatus } from "../../shared/enums/LiveSessionStatus";

import { LiveSessionBookingStatus } from "../../shared/enums/LiveSessionBookingStatus";

import { LiveSessionPolicy } from "./LiveSessionPolicy";

export class LiveSessionBookingPolicy {

    static readonly RESERVATION_DURATION_MINUTES = 15;

    static validateReservation(
        session: LiveSession,
        userId: string,
        now: Date = new Date(),
    ): void {
        if (!userId.trim()) {
            throw new Error("Invalid learner identity");
        }

        if (!Number.isFinite(now.getTime())) {
            throw new Error("Invalid current time");
        }

        if (session.teacherId === userId) {
            throw new Error(
                "Teachers cannot book their own live sessions",
            );
        }

        if (session.status !== LiveSessionStatus.SCHEDULED) {
            throw new Error(
                "Session is not available for booking",
            );
        }

        const startTime =
            session.scheduledStartAt.getTime();

        if (
            !Number.isFinite(startTime) ||
            startTime <= now.getTime()
        ) {
            throw new Error(
                "Session booking period has ended",
            );
        }

        LiveSessionPolicy.validatePrice(session.price);

        if (LiveSessionPolicy.getAvailableSeats(session) <= 0) {
            throw new Error(
                "Live session is fully booked",
            );
        }
    }

    static calculateReservationExpiry(
        scheduledStartAt: Date,
        now: Date = new Date(),
    ): Date {

        const currentTime = now.getTime();

        const startTime =
            scheduledStartAt.getTime();

        if (
            !Number.isFinite(currentTime) ||
            !Number.isFinite(startTime) ||
            startTime <= currentTime
        ) {
            throw new Error(
                "Invalid reservation schedule",
            );
        }

        const defaultExpiry =
            currentTime +
            this.RESERVATION_DURATION_MINUTES *
                60 *
                1000;

        return new Date(
            Math.min(defaultExpiry, startTime),
        );
    }

    static isReservationExpired(
        booking: LiveSessionBooking,
        now: Date = new Date(),
    ): boolean {

        if (
            booking.status !==
            LiveSessionBookingStatus.RESERVED
        ) {
            return false;
        }

        const expiresAt =
            booking.reservationExpiresAt?.getTime();

        if (
            expiresAt === undefined ||
            !Number.isFinite(expiresAt) ||
            !Number.isFinite(now.getTime())
        ) {
            throw new Error(
                "Invalid reservation expiration data",
            );
        }

        return expiresAt <= now.getTime();
    }

    static hasConfirmedBooking(
        booking: LiveSessionBooking,
    ): boolean {

        return (
            booking.status ===
                LiveSessionBookingStatus.CONFIRMED &&
            Boolean(booking.paymentId)
        );
    }

    static blocksNewReservation(
        booking: LiveSessionBooking,
    ): boolean {

        return (
            booking.status ===
                LiveSessionBookingStatus.RESERVED ||

            booking.status ===
                LiveSessionBookingStatus.CONFIRMED ||

            booking.status ===
                LiveSessionBookingStatus.REFUND_PENDING ||

            this.hasCheckoutIntent(booking)
        );
    }

    static isUnpaidBooking(
        booking: LiveSessionBooking,
    ): boolean {

        return (
            booking.paymentId === undefined &&

            booking.bookedAt === undefined &&

            booking.refundedAt === undefined
        );
    }

    static hasCheckoutIntent(
        booking: LiveSessionBooking,
    ): boolean {

        return booking.checkoutIntentId !== undefined;
    }

    static canClaimCheckout(
        booking: LiveSessionBooking,
        now: Date = new Date(),
    ): boolean {

        return (
            booking.status ===
                LiveSessionBookingStatus.RESERVED &&

            this.isUnpaidBooking(booking) &&

            !this.hasCheckoutIntent(booking) &&

            !this.isReservationExpired(
                booking,
                now,
            )
        );
    }

    static canRenewReservation(
        booking: LiveSessionBooking,
    ): boolean {

        const eligibleStatus =
            booking.status ===
                LiveSessionBookingStatus.EXPIRED ||

            booking.status ===
                LiveSessionBookingStatus.CANCELLED;

        return (
            eligibleStatus &&

            this.isUnpaidBooking(booking) &&

            !this.hasCheckoutIntent(booking)
        );
    }

    static canCancelReservation(
        booking: LiveSessionBooking,
        now: Date = new Date(),
    ): boolean {

        return (
            booking.status ===
                LiveSessionBookingStatus.RESERVED &&

            this.isUnpaidBooking(booking) &&

            !this.hasCheckoutIntent(booking) &&

            !this.isReservationExpired(
                booking,
                now,
            )
        );
    }
}