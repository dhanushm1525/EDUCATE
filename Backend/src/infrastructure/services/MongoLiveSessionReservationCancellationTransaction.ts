import mongoose, { ClientSession } from "mongoose";

import {
    CancelLiveSessionReservationInput,
    CancelLiveSessionReservationResult,
    ILiveSessionReservationCancellationTransaction,
} from "../../application/interfaces/services/ILiveSessionReservationCancellationTransaction";

import { IMongoLiveSessionReservationExpirationTransaction } from "./IMongoLiveSessionReservationExpirationTransaction";

import { LiveSessionBooking } from "../../domain/entities/LiveSessionBooking";

import { LiveSessionBookingPolicy } from "../../domain/policies/LiveSessionBookingPolicy";
import { LiveSessionPolicy } from "../../domain/policies/LiveSessionPolicy";

import { LiveSessionBookingStatus } from "../../shared/enums/LiveSessionBookingStatus";

import { LiveSessionBookingModel } from "../database/models/LiveSessionBookingModel";
import { LiveSessionModel } from "../database/models/LiveSessionModel";

import { LiveSessionBookingPersistenceMapper } from "../mappers/LiveSessionBookingPersistenceMapper";

import { AppError } from "../../shared/errors/AppError";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

const MONGO_ID_PATTERN =
    /^[a-fA-F0-9]{24}$/;

const UUID_V4_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class MongoLiveSessionReservationCancellationTransaction
    implements ILiveSessionReservationCancellationTransaction {
    constructor(
        private readonly _expirationTransaction: IMongoLiveSessionReservationExpirationTransaction,
    ) { }

    async execute(
        input: CancelLiveSessionReservationInput,
    ): Promise<CancelLiveSessionReservationResult> {

        this.validateInput(input);

        const normalizedInput =
            this.normalizeInput(input);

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
    // TRANSACTION ORCHESTRATION
    // ============================================

    private async cancelWithinTransaction(
        input: CancelLiveSessionReservationInput,
        session: ClientSession,
    ): Promise<CancelLiveSessionReservationResult> {

        const booking =
            await this.findOwnedBooking(
                input.bookingId,
                input.userId,
                session,
            );

        this.ensureCancellableBooking(
            booking,
            input.reservationAttemptId,
        );

        // ============================================
        // HANDLE ALREADY RELEASED RESERVATIONS
        // ============================================

        if (
            this.isAlreadyReleased(
                booking.status,
            )
        ) {

            return {
                booking,
                alreadyReleased: true,
            };
        }

        // ============================================
        // VALIDATE BOOKING STATUS
        // ============================================

        if (
            booking.status !==
            LiveSessionBookingStatus.RESERVED
        ) {

            throw new AppError(
                "Only unpaid reservations can be cancelled",
                HttpStatusCode.CONFLICT,
            );
        }

        const now = new Date();

        // ============================================
        // HANDLE EXPIRED RESERVATIONS
        // ============================================

        if (
            LiveSessionBookingPolicy.isReservationExpired(
                booking,
                now,
            )
        ) {

            return this.expireReservation(
                input,
                session,
            );
        }

        // ============================================
        // PROTECT ASSOCIATED CHECKOUT
        // ============================================

        if (
            LiveSessionBookingPolicy.hasCheckoutIntent(
                booking,
            )
        ) {

            throw new AppError(
                "Reservation has an associated checkout. Checkout must be resolved before cancellation",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // VALIDATE CANCELLATION POLICY
        // ============================================

        if (
            !LiveSessionBookingPolicy.canCancelReservation(
                booking,
                now,
            )
        ) {

            throw new AppError(
                "Reservation cannot be cancelled",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // RELEASE RESERVED SEAT
        // ============================================

        await this.releaseReservedSeat(
            booking.liveSessionId,
            session,
        );

        // ============================================
        // UPDATE BOOKING STATUS
        // ============================================

        const cancelledBooking =
            await this.markBookingAsCancelled(
                input,
                session,
            );

        return {
            booking: cancelledBooking,

            alreadyReleased: false,
        };
    }

    // ============================================
    // FIND OWNED BOOKING
    // ============================================

    private async findOwnedBooking(
        bookingId: string,
        userId: string,
        session: ClientSession,
    ): Promise<LiveSessionBooking> {

        const bookingDocument =
            await LiveSessionBookingModel.findOne({
                _id: bookingId,
                userId,
            }).session(session);

        if (!bookingDocument) {

            throw new AppError(
                "Live session booking not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        return LiveSessionBookingPersistenceMapper.toDomain(
            bookingDocument,
        );
    }

    // ============================================
    // VALIDATE CANCELLABLE BOOKING
    // ============================================

    private ensureCancellableBooking(
        booking: LiveSessionBooking,
        expectedAttemptId: string,
    ): void {

        if (
            booking.reservationAttemptId !==
            expectedAttemptId
        ) {

            throw new AppError(
                "Reservation attempt has changed. Please refresh and retry",
                HttpStatusCode.CONFLICT,
            );
        }

        if (
            !LiveSessionBookingPolicy.isUnpaidBooking(
                booking,
            )
        ) {

            throw new AppError(
                "A payment is associated with this booking",
                HttpStatusCode.CONFLICT,
            );
        }
    }

    // ============================================
    // CHECK IDEMPOTENT CANCELLATION
    // ============================================

    private isAlreadyReleased(
        status: LiveSessionBookingStatus,
    ): boolean {

        return (
            status ===
            LiveSessionBookingStatus.CANCELLED ||

            status ===
            LiveSessionBookingStatus.EXPIRED
        );
    }

    // ============================================
    // EXPIRE RESERVATION
    // ============================================

    private async expireReservation(
        input: CancelLiveSessionReservationInput,
        session: ClientSession,
    ): Promise<CancelLiveSessionReservationResult> {

        const expirationResult =
            await this._expirationTransaction.expireWithinTransaction(
                {
                    bookingId:
                        input.bookingId,

                    reservationAttemptId:
                        input.reservationAttemptId,
                },
                session,
            );

        if (!expirationResult.expired) {

            throw new AppError(
                "Reservation state has changed. Please retry",
                HttpStatusCode.CONFLICT,
            );
        }

        const expiredBooking =
            await LiveSessionBookingModel.findById(
                input.bookingId,
            ).session(session);

        if (!expiredBooking) {

            throw new AppError(
                "Unable to retrieve expired reservation",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        return {
            booking:
                LiveSessionBookingPersistenceMapper.toDomain(
                    expiredBooking,
                ),

            alreadyReleased: false,
        };
    }

    // ============================================
    // RELEASE RESERVED SEAT
    // ============================================

    private async releaseReservedSeat(
        liveSessionId: string,
        session: ClientSession,
    ): Promise<void> {

        const liveSession =
            await LiveSessionModel.findById(
                liveSessionId,
            ).session(session);

        if (!liveSession) {

            throw new AppError(
                "Associated live session not found",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        LiveSessionPolicy.validateSeatCounters(
            liveSession.maxParticipants,
            liveSession.reservedSeats,
            liveSession.confirmedSeats,
        );

        if (liveSession.reservedSeats <= 0) {

            throw new AppError(
                "Invalid reserved seat count",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        const nextUpdatedAt = new Date(
            Math.max(
                Date.now(),
                liveSession.updatedAt.getTime() + 1,
            ),
        );

        const updatedSession =
            await LiveSessionModel.findOneAndUpdate(
                {
                    _id: liveSession._id,

                    reservedSeats: {
                        $gt: 0,
                    },

                    updatedAt:
                        liveSession.updatedAt,
                },
                {
                    $inc: {
                        reservedSeats: -1,
                    },

                    $set: {
                        updatedAt:
                            nextUpdatedAt,
                    },
                },
                {
                    new: true,
                    timestamps: false,
                    session,
                },
            );

        if (!updatedSession) {

            throw new AppError(
                "Unable to release reserved seat",
                HttpStatusCode.CONFLICT,
            );
        }
    }

    // ============================================
    // MARK BOOKING AS CANCELLED
    // ============================================

    private async markBookingAsCancelled(
        input: CancelLiveSessionReservationInput,
        session: ClientSession,
    ): Promise<LiveSessionBooking> {

        const now = new Date();

        const cancelledBooking =
            await LiveSessionBookingModel.findOneAndUpdate(
                {
                    _id: input.bookingId,

                    userId: input.userId,

                    reservationAttemptId:
                        input.reservationAttemptId,

                    status:
                        LiveSessionBookingStatus.RESERVED,

                    reservationExpiresAt: {
                        $gt: now,
                    },

                    checkoutIntentId: {
                        $exists: false,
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
                    $set: {
                        status:
                            LiveSessionBookingStatus.CANCELLED,

                        cancelledAt:
                            now,

                        cancellationReason:
                            "Reservation cancelled by learner",

                        cancelledBy:
                            input.userId,
                    },
                },
                {
                    new: true,
                    runValidators: true,
                    session,
                },
            );

        if (!cancelledBooking) {

            throw new AppError(
                "Reservation state has changed. Please retry",
                HttpStatusCode.CONFLICT,
            );
        }

        return LiveSessionBookingPersistenceMapper.toDomain(
            cancelledBooking,
        );
    }

    // ============================================
    // VALIDATE INPUT
    // ============================================

    private validateInput(
        input: CancelLiveSessionReservationInput,
    ): void {

        if (
            !MONGO_ID_PATTERN.test(input.bookingId) ||

            !MONGO_ID_PATTERN.test(input.userId)
        ) {

            throw new AppError(
                "Invalid resource identity",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            !UUID_V4_PATTERN.test(
                input.reservationAttemptId,
            )
        ) {

            throw new AppError(
                "Invalid reservation attempt identity",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    // ============================================
    // NORMALIZE INPUT
    // ============================================

    private normalizeInput(
        input: CancelLiveSessionReservationInput,
    ): CancelLiveSessionReservationInput {

        return {
            bookingId:
                input.bookingId.toLowerCase(),

            userId:
                input.userId.toLowerCase(),

            reservationAttemptId:
                input.reservationAttemptId.toLowerCase(),
        };
    }
}