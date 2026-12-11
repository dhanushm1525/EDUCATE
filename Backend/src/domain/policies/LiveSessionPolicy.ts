import { LiveSession } from "../entities/LiveSession";

export class LiveSessionPolicy {
    static readonly MIN_PRICE = 100;

    static readonly MAX_PARTICIPANTS = 25;

    static validateTitle(title: string): void {
        const value = title.trim();

        if (value.length < 3 || value.length > 150) {
            throw new Error(
                "Session title must contain between 3 and 150 characters",
            );
        }
    }

    static validateDescription(description: string): void {
        const value = description.trim();

        if (value.length < 10 || value.length > 5000) {
            throw new Error(
                "Session description must contain between 10 and 5000 characters",
            );
        }
    }

    static validateLanguage(language: string): void {
        const value = language.trim();

        if (value.length < 2 || value.length > 50) {
            throw new Error("Invalid session language");
        }
    }

    static validatePrice(price: number): void {
        if (
            !Number.isSafeInteger(price) ||
            price < this.MIN_PRICE
        ) {
            throw new Error(
                "Live session price must be at least 100 paise",
            );
        }
    }

    static validateCapacity(maxParticipants: number): void {
        if (
            !Number.isSafeInteger(maxParticipants) ||
            maxParticipants < 1 ||
            maxParticipants > this.MAX_PARTICIPANTS
        ) {
            throw new Error(
                "Live session capacity must be between 1 and 25 learners",
            );
        }
    }

    static validateDuration(durationMinutes: number): void {
        if (
            !Number.isSafeInteger(durationMinutes) ||
            durationMinutes <= 0
        ) {
            throw new Error(
                "Session duration must be a positive integer",
            );
        }
    }

    static calculateScheduledEnd(
        scheduledStartAt: Date,
        durationMinutes: number,
    ): Date {
        this.validateDuration(durationMinutes);

        const startTime = scheduledStartAt.getTime();

        if (!Number.isFinite(startTime)) {
            throw new Error("Invalid scheduled start time");
        }

        const durationMs = durationMinutes * 60 * 1000;

        if (!Number.isSafeInteger(durationMs)) {
            throw new Error("Session duration is too large");
        }

        const endTime = startTime + durationMs;

        if (!Number.isSafeInteger(endTime)) {
            throw new Error("Invalid scheduled end time");
        }

        const scheduledEndAt = new Date(endTime);

        if (!Number.isFinite(scheduledEndAt.getTime())) {
            throw new Error("Invalid scheduled end time");
        }

        return scheduledEndAt;
    }

    static validateSchedule(
        scheduledStartAt: Date,
        durationMinutes: number,
        now: Date = new Date(),
    ): Date {
        const scheduledEndAt = this.calculateScheduledEnd(
            scheduledStartAt,
            durationMinutes,
        );

        if (!Number.isFinite(now.getTime())) {
            throw new Error("Invalid current time");
        }

        if (scheduledStartAt.getTime() <= now.getTime()) {
            throw new Error(
                "Session must be scheduled for a future time",
            );
        }

        return scheduledEndAt;
    }

    static validateSeatCounters(
        maxParticipants: number,
        reservedSeats: number,
        confirmedSeats: number,
    ): void {
        this.validateCapacity(maxParticipants);

        if (
            !Number.isSafeInteger(reservedSeats) ||
            !Number.isSafeInteger(confirmedSeats) ||
            reservedSeats < 0 ||
            confirmedSeats < 0
        ) {
            throw new Error("Invalid session seat counters");
        }

        if (
            reservedSeats + confirmedSeats >
            maxParticipants
        ) {
            throw new Error(
                "Reserved and confirmed seats exceed session capacity",
            );
        }
    }

    static getAvailableSeats(
        session: LiveSession,
    ): number {
        this.validateSeatCounters(
            session.maxParticipants,
            session.reservedSeats,
            session.confirmedSeats,
        );

        return (
            session.maxParticipants -
            session.reservedSeats -
            session.confirmedSeats
        );
    }

    static validateForScheduling(
        session: LiveSession,
        now: Date = new Date(),
    ): void {
        this.validateTitle(session.title);

        this.validateDescription(session.description);

        this.validateLanguage(session.language);

        this.validatePrice(session.price);

        if (session.currency !== "INR") {
            throw new Error("Unsupported session currency");
        }

        this.validateSeatCounters(
            session.maxParticipants,
            session.reservedSeats,
            session.confirmedSeats,
        );

        const expectedEnd = this.validateSchedule(
            session.scheduledStartAt,
            session.durationMinutes,
            now,
        );

        if (
            expectedEnd.getTime() !==
            session.scheduledEndAt.getTime()
        ) {
            throw new Error(
                "Scheduled end time does not match session duration",
            );
        }
    }
}