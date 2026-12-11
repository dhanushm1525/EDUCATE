import mongoose, { ClientSession } from "mongoose";

import {
    ExpireLiveSessionReservationInput,
    ExpireLiveSessionReservationResult,
    ILiveSessionReservationExpirationTransaction,
} from "../../application/interfaces/services/ILiveSessionReservationExpirationTransaction";

import { IMongoLiveSessionReservationExpirationTransaction } from "./IMongoLiveSessionReservationExpirationTransaction";

import { LiveSessionBookingStatus } from "../../shared/enums/LiveSessionBookingStatus";

import { LiveSessionBookingModel } from "../database/models/LiveSessionBookingModel";

import { LiveSessionModel } from "../database/models/LiveSessionModel";

import { AppError } from "../../shared/errors/AppError";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoLiveSessionReservationExpirationTransaction
    implements
    ILiveSessionReservationExpirationTransaction,
    IMongoLiveSessionReservationExpirationTransaction {

    async execute(
        input: ExpireLiveSessionReservationInput,
    ): Promise<ExpireLiveSessionReservationResult> {

        const session =
            await mongoose.startSession();

        try {

            return await session.withTransaction(
                async () => {

                    return this.expireWithinTransaction(
                        input,
                        session,
                    );
                },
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

    async expireWithinTransaction(
        input: ExpireLiveSessionReservationInput,
        session: ClientSession,
    ): Promise<ExpireLiveSessionReservationResult> {

        if (!session.inTransaction()) {

            throw new AppError(
                "Reservation expiration requires an active transaction",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        const now = new Date();

        // ============================================
        // FIND ELIGIBLE EXPIRED RESERVATION
        // ============================================

        const booking =
            await LiveSessionBookingModel.findOne({
                _id: input.bookingId,

                reservationAttemptId:
                    input.reservationAttemptId,

                status:
                    LiveSessionBookingStatus.RESERVED,

                reservationExpiresAt: {
                    $lte: now,
                },
            }).session(session);

        if (!booking) {

            return {
                expired: false,
            };
        }

        // ============================================
        // RELEASE RESERVED SEAT
        // ============================================

        const currentSession =
            await LiveSessionModel.findById(
                booking.liveSessionId,
            ).session(session);

        if (!currentSession) {

            throw new AppError(
                "Live session associated with reservation was not found",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        const nextUpdatedAt =
            new Date(
                Math.max(
                    Date.now(),
                    currentSession.updatedAt.getTime() + 1,
                ),
            );

        const updatedSession =
            await LiveSessionModel.findOneAndUpdate(
                {
                    _id: booking.liveSessionId,

                    reservedSeats: {
                        $gt: 0,
                    },

                    updatedAt:
                        currentSession.updatedAt,
                },
                {
                    $inc: {
                        reservedSeats: -1,
                    },

                    $set: {
                        updatedAt: nextUpdatedAt,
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
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        // ============================================
        // MARK BOOKING AS EXPIRED
        // ============================================

        const expiredBooking =
            await LiveSessionBookingModel.findOneAndUpdate(
                {
                    _id: booking._id,

                    reservationAttemptId:
                        input.reservationAttemptId,

                    status:
                        LiveSessionBookingStatus.RESERVED,

                    reservationExpiresAt: {
                        $lte: now,
                    },
                },
                {
                    $set: {
                        status:
                            LiveSessionBookingStatus.EXPIRED,
                    },
                },
                {
                    new: true,
                    runValidators: true,
                    session,
                },
            );

        if (!expiredBooking) {

            throw new AppError(
                "Unable to expire live session reservation",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        return {
            expired: true,
        };
    }
}