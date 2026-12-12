import mongoose, { ClientSession } from "mongoose";
import { randomUUID } from "node:crypto";

import {
    ILiveSessionReservationTransaction,
    ReserveLiveSessionInput,
    ReserveLiveSessionResult,
} from "../../application/interfaces/services/ILiveSessionReservationTransaction";

import { IMongoLiveSessionReservationExpirationTransaction } from "./IMongoLiveSessionReservationExpirationTransaction";

import { LiveSessionBooking } from "../../domain/entities/LiveSessionBooking";
import { LiveSessionBookingPolicy } from "../../domain/policies/LiveSessionBookingPolicy";
import { LiveSessionPolicy } from "../../domain/policies/LiveSessionPolicy";

import { LiveSessionStatus } from "../../shared/enums/LiveSessionStatus";
import { LiveSessionBookingStatus } from "../../shared/enums/LiveSessionBookingStatus";
import { UserRole } from "../../shared/enums/UserRole";
import { UserStatus } from "../../shared/enums/UserStatus";
import { CategoryStatus } from "../../shared/enums/CategoryStatus";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

import { LiveSessionModel } from "../database/models/LiveSessionModel";
import { LiveSessionBookingModel } from "../database/models/LiveSessionBookingModel";
import { UserModel } from "../database/models/UserModel";
import { CategoryModel } from "../database/models/CategoryModel";

import { LiveSessionPersistenceMapper } from "../mappers/LiveSessionPersistenceMapper";
import { LiveSessionBookingPersistenceMapper } from "../mappers/LiveSessionBookingPersistenceMapper";

import { AppError } from "../../shared/errors/AppError";

type ReservationTransactionOutcome =
    | {
        success: true;
        result: ReserveLiveSessionResult;
    }
    | {
        success: false;
        error: AppError;
    };

export class MongoLiveSessionReservationTransaction
    implements ILiveSessionReservationTransaction {
    constructor(
        private readonly _expirationTransaction: IMongoLiveSessionReservationExpirationTransaction,
    ) { }

    async execute(
        input: ReserveLiveSessionInput,
    ): Promise<ReserveLiveSessionResult> {

        this.validateId(input.liveSessionId);
        this.validateId(input.userId);

        const normalizedInput: ReserveLiveSessionInput = {
            liveSessionId:
                input.liveSessionId.toLowerCase(),

            userId:
                input.userId.toLowerCase(),
        };

        const session = await mongoose.startSession();

        try {

            const outcome = await session.withTransaction(
                async () =>
                    this.reserveWithinTransaction(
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

            if (!outcome.success) {
                throw outcome.error;
            }

            return outcome.result;

        } finally {

            await session.endSession();
        }
    }

    private async reserveWithinTransaction(
        input: ReserveLiveSessionInput,
        session: ClientSession,
    ): Promise<ReservationTransactionOutcome> {

        // ============================================
        // FIND LIVE SESSION
        // ============================================

        const initialDocument =
            await LiveSessionModel.findById(
                input.liveSessionId,
            ).session(session);

        if (!initialDocument) {

            throw new AppError(
                "Live session not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        // ============================================
        // VALIDATE USER ELIGIBILITY
        // ============================================

        await this.validateParticipants(
            input.userId,
            initialDocument.teacherId.toString(),
            session,
        );

        // ============================================
        // VALIDATE CATEGORY ELIGIBILITY
        // ============================================

        await this.validateCategoryEligibility(
            initialDocument.categoryId.toString(),
            session,
        );

        // ============================================
        // VALIDATE SESSION AVAILABILITY
        // ============================================

        this.validateSessionAvailability(
            initialDocument.status,
            initialDocument.scheduledStartAt,
        );

        // ============================================
        // PROCESS EXPIRED RESERVATIONS
        // ============================================

        await this.expireSessionReservations(
            input.liveSessionId,
            session,
        );

        // ============================================
        // RELOAD SESSION AFTER EXPIRATION
        // ============================================

        const currentDocument =
            await LiveSessionModel.findById(
                input.liveSessionId,
            ).session(session);

        if (!currentDocument) {

            throw new AppError(
                "Live session not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        const liveSession =
            LiveSessionPersistenceMapper.toDomain(
                currentDocument,
            );

        const now = new Date();

        // ============================================
        // RECHECK SESSION AVAILABILITY
        // ============================================

        if (
            liveSession.status !==
            LiveSessionStatus.SCHEDULED ||

            liveSession.scheduledStartAt.getTime() <=
            now.getTime()
        ) {

            return this.rejectReservation(
                "Session booking period has ended",
            );
        }

        // ============================================
        // FIND EXISTING BOOKING
        // ============================================

        const existingDocument =
            await LiveSessionBookingModel.findOne({
                liveSessionId: input.liveSessionId,
                userId: input.userId,
            }).session(session);

        if (existingDocument) {

            const existingBooking =
                LiveSessionBookingPersistenceMapper.toDomain(
                    existingDocument,
                );

            // ========================================
            // RETURN EXISTING ACTIVE RESERVATION
            // ========================================

            if (
                existingBooking.status ===
                LiveSessionBookingStatus.RESERVED
            ) {

                if (
                    LiveSessionBookingPolicy.isReservationExpired(
                        existingBooking,
                        now,
                    )
                ) {

                    return this.rejectReservation(
                        "Reservation has expired. Please retry",
                    );
                }

                return {
                    success: true,

                    result: {
                        booking: existingBooking,
                        alreadyReserved: true,
                    },
                };
            }

            // ========================================
            // VALIDATE RENEWAL ELIGIBILITY
            // ========================================

            if (
                !LiveSessionBookingPolicy.canRenewReservation(
                    existingBooking,
                )
            ) {

                return this.rejectReservation(
                    "An existing booking, payment or unresolved checkout prevents a new reservation",
                );
            }
        }

        // ============================================
        // VALIDATE DOMAIN INVARIANTS
        // ============================================

        LiveSessionPolicy.validateSeatCounters(
            liveSession.maxParticipants,
            liveSession.reservedSeats,
            liveSession.confirmedSeats,
        );

        LiveSessionPolicy.validatePrice(
            liveSession.price,
        );

        if (
            LiveSessionPolicy.getAvailableSeats(
                liveSession,
            ) <= 0
        ) {

            return this.rejectReservation(
                "Live session is fully booked",
            );
        }

        LiveSessionBookingPolicy.validateReservation(
            liveSession,
            input.userId,
            now,
        );

        // ============================================
        // GENERATE RESERVATION DETAILS
        // ============================================

        const reservationAttemptId = randomUUID();

        const reservationExpiresAt =
            LiveSessionBookingPolicy.calculateReservationExpiry(
                liveSession.scheduledStartAt,
                now,
            );

        // ============================================
        // ATOMICALLY RESERVE ONE SEAT
        // ============================================

        const updatedSession =
            await LiveSessionModel.findOneAndUpdate(
                {
                    _id: input.liveSessionId,

                    teacherId: {
                        $ne: input.userId,
                    },

                    status:
                        LiveSessionStatus.SCHEDULED,

                    scheduledStartAt: {
                        $gt: new Date(),
                    },

                    reservedSeats: {
                        $gte: 0,
                    },

                    confirmedSeats: {
                        $gte: 0,
                    },

                    $expr: {
                        $lt: [
                            {
                                $add: [
                                    "$reservedSeats",
                                    "$confirmedSeats",
                                ],
                            },
                            "$maxParticipants",
                        ],
                    },
                },
                {
                    $inc: {
                        reservedSeats: 1,
                    },

                    $set: {
                        updatedAt: new Date(
                            Math.max(
                                Date.now(),
                                currentDocument.updatedAt.getTime() + 1,
                            ),
                        ),
                    },
                },
                {
                    new: true,
                    timestamps: false,
                    session,
                },
            );

        if (!updatedSession) {

            return this.rejectReservation(
                "Session is no longer available for booking",
            );
        }

        // ============================================
        // RENEW EXISTING UNPAID BOOKING
        // ============================================

        if (existingDocument) {

            const renewedBooking =
                await LiveSessionBookingModel.findOneAndUpdate(
                    {
                        _id: existingDocument._id,

                        reservationAttemptId:
                            existingDocument.reservationAttemptId,

                        status: {
                            $in: [
                                LiveSessionBookingStatus.EXPIRED,
                                LiveSessionBookingStatus.CANCELLED,
                            ],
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
                            reservationAttemptId,

                            reservationExpiresAt,

                            amount:
                                updatedSession.price,

                            status:
                                LiveSessionBookingStatus.RESERVED,
                        },

                        $unset: {
                            cancelledAt: 1,
                            cancellationReason: 1,
                            cancelledBy: 1,
                        },
                    },
                    {
                        new: true,
                        runValidators: true,
                        session,
                    },
                );

            if (!renewedBooking) {

                throw new AppError(
                    "Unable to renew live session reservation",
                    HttpStatusCode.CONFLICT,
                );
            }

            return {
                success: true,

                result: {
                    booking:
                        LiveSessionBookingPersistenceMapper.toDomain(
                            renewedBooking,
                        ),

                    alreadyReserved: false,
                },
            };
        }

        // ============================================
        // CREATE NEW BOOKING
        // ============================================

        const booking: LiveSessionBooking = {
            liveSessionId: input.liveSessionId,

            userId: input.userId,

            reservationAttemptId,

            amount: updatedSession.price,

            currency: "INR",

            status:
                LiveSessionBookingStatus.RESERVED,

            reservationExpiresAt,

            createdAt: now,

            updatedAt: now,
        };

        const [createdBooking] =
            await LiveSessionBookingModel.create(
                [
                    LiveSessionBookingPersistenceMapper.toPersistence(
                        booking,
                    ),
                ],
                {
                    session,
                },
            );

        return {
            success: true,

            result: {
                booking:
                    LiveSessionBookingPersistenceMapper.toDomain(
                        createdBooking,
                    ),

                alreadyReserved: false,
            },
        };
    }

    // ============================================
    // PROCESS EXPIRED RESERVATIONS
    // ============================================

    private async expireSessionReservations(
        liveSessionId: string,
        session: ClientSession,
    ): Promise<void> {

        const expiredBookings =
            await LiveSessionBookingModel.find({
                liveSessionId,

                status:
                    LiveSessionBookingStatus.RESERVED,

                reservationExpiresAt: {
                    $lte: new Date(),
                },
            })
                .sort({
                    reservationExpiresAt: 1,
                    _id: 1,
                })
                .session(session);

        for (const booking of expiredBookings) {

            await this._expirationTransaction.expireWithinTransaction(
                {
                    bookingId:
                        booking._id.toString(),

                    reservationAttemptId:
                        booking.reservationAttemptId,
                },
                session,
            );
        }
    }

    // ============================================
    // VALIDATE PARTICIPANTS
    // ============================================

    private async validateParticipants(
        userId: string,
        teacherId: string,
        session: ClientSession,
    ): Promise<void> {

        if (userId === teacherId) {

            throw new AppError(
                "Teachers cannot book their own live sessions",
                HttpStatusCode.FORBIDDEN,
            );
        }

        const learner =
            await UserModel.findById(
                userId,
            ).session(session);

        if (
            !learner ||

            learner.status !== UserStatus.ACTIVE ||

            !learner.isVerified ||

            (
                learner.role !== UserRole.STUDENT &&
                learner.role !== UserRole.TEACHER
            )
        ) {

            throw new AppError(
                "Learner account is not eligible for booking",
                HttpStatusCode.FORBIDDEN,
            );
        }

        const teacher =
            await UserModel.findById(
                teacherId,
            ).session(session);

        if (
            !teacher ||

            teacher.status !== UserStatus.ACTIVE ||

            teacher.role !== UserRole.TEACHER ||

            !teacher.isVerified
        ) {

            throw new AppError(
                "The session teacher is currently unavailable",
                HttpStatusCode.CONFLICT,
            );
        }
    }

    // ============================================
    // VALIDATE SESSION AVAILABILITY
    // ============================================

    private validateSessionAvailability(
        status: LiveSessionStatus,
        scheduledStartAt: Date,
    ): void {

        if (status !== LiveSessionStatus.SCHEDULED) {

            throw new AppError(
                "Session is not available for booking",
                HttpStatusCode.CONFLICT,
            );
        }

        if (
            scheduledStartAt.getTime() <= Date.now()
        ) {

            throw new AppError(
                "Session booking period has ended",
                HttpStatusCode.CONFLICT,
            );
        }
    }

    // ============================================
    // TRANSACTION OUTCOME HELPER
    // ============================================

    private rejectReservation(
        message: string,
    ): ReservationTransactionOutcome {

        return {
            success: false,

            error: new AppError(
                message,
                HttpStatusCode.CONFLICT,
            ),
        };
    }

    // ============================================
    // VALIDATE RESOURCE ID
    // ============================================

    private validateId(id: string): void {

        if (
            typeof id !== "string" ||
            !/^[a-fA-F0-9]{24}$/.test(id)
        ) {

            throw new AppError(
                "Invalid resource ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    // ============================================
    // VALIDATE CATEGORY ELIGIBILITY
    // ============================================

    private async validateCategoryEligibility(
        categoryId: string,
        session: ClientSession,
    ): Promise<void> {

        const category =
            await CategoryModel.findOne({
                _id: categoryId,

                status:
                    CategoryStatus.ACTIVE,
            })
                .select("_id")
                .session(session)
                .lean();

        if (!category) {

            throw new AppError(
                "The live session category is currently unavailable",
                HttpStatusCode.CONFLICT,
            );
        }
    }
}