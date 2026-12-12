import mongoose, { ClientSession } from "mongoose";

import {
    ClaimLiveSessionCheckoutInput,
    ClaimLiveSessionCheckoutResult,
    ILiveSessionCheckoutClaimTransaction,
} from "../../application/interfaces/services/ILiveSessionCheckoutClaimTransaction";

import { LiveSessionBooking } from "../../domain/entities/LiveSessionBooking";
import { LiveSessionCheckoutIntent } from "../../domain/entities/LiveSessionCheckoutIntent";

import { LiveSessionBookingPolicy } from "../../domain/policies/LiveSessionBookingPolicy";
import { LiveSessionCheckoutIntentPolicy } from "../../domain/policies/LiveSessionCheckoutIntentPolicy";

import { LiveSessionBookingStatus } from "../../shared/enums/LiveSessionBookingStatus";
import { LiveSessionCheckoutIntentStatus } from "../../shared/enums/LiveSessionCheckoutIntentStatus";
import { LiveSessionStatus } from "../../shared/enums/LiveSessionStatus";
import { UserRole } from "../../shared/enums/UserRole";
import { UserStatus } from "../../shared/enums/UserStatus";
import { CategoryStatus } from "../../shared/enums/CategoryStatus";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

import { LiveSessionBookingModel } from "../database/models/LiveSessionBookingModel";
import { LiveSessionCheckoutIntentModel } from "../database/models/LiveSessionCheckoutIntentModel";
import { LiveSessionModel } from "../database/models/LiveSessionModel";
import { UserModel } from "../database/models/UserModel";
import { CategoryModel } from "../database/models/CategoryModel";

import { LiveSessionBookingPersistenceMapper } from "../mappers/LiveSessionBookingPersistenceMapper";
import { LiveSessionCheckoutIntentPersistenceMapper } from "../mappers/LiveSessionCheckoutIntentPersistenceMapper";

import { AppError } from "../../shared/errors/AppError";

const MONGO_ID_PATTERN =
    /^[a-fA-F0-9]{24}$/;

const UUID_V4_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class MongoLiveSessionCheckoutClaimTransaction
    implements ILiveSessionCheckoutClaimTransaction
{
    async execute(
        input: ClaimLiveSessionCheckoutInput,
    ): Promise<ClaimLiveSessionCheckoutResult> {

        this.validateInput(input);

        const normalizedInput =
            this.normalizeInput(input);

        const session =
            await mongoose.startSession();

        try {

            return await session.withTransaction(
                async () =>
                    this.claimWithinTransaction(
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

    private async claimWithinTransaction(
        input: ClaimLiveSessionCheckoutInput,
        session: ClientSession,
    ): Promise<ClaimLiveSessionCheckoutResult> {

        // ========================================
        // FIND OWNED BOOKING
        // ========================================

        const bookingDocument =
            await LiveSessionBookingModel.findOne({
                _id: input.bookingId,

                userId: input.userId,
            }).session(session);

        if (!bookingDocument) {

            throw new AppError(
                "Live session booking not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        const booking =
            LiveSessionBookingPersistenceMapper.toDomain(
                bookingDocument,
            );

        // ========================================
        // VALIDATE RESERVATION IDENTITY
        // ========================================

        if (
            booking.reservationAttemptId !==
            input.reservationAttemptId
        ) {

            throw new AppError(
                "Reservation attempt has changed. Please refresh and retry",
                HttpStatusCode.CONFLICT,
            );
        }

        // ========================================
        // VALIDATE RESERVATION STATE
        // ========================================

        this.validateReservationState(
            booking,
            new Date(),
        );

        // ========================================
        // VALIDATE SESSION AND PARTICIPANTS
        // ========================================

        await this.validateSessionEligibility(
            booking,
            session,
        );

        // ========================================
        // FIND EXISTING CHECKOUT INTENT
        // ========================================

        const existingDocument =
            await LiveSessionCheckoutIntentModel.findOne({
                reservationAttemptId:
                    input.reservationAttemptId,
            }).session(session);

        if (existingDocument) {

            const existingIntent =
                LiveSessionCheckoutIntentPersistenceMapper.toDomain(
                    existingDocument,
                );

            this.validateExistingIntent(
                booking,
                existingIntent,
            );

            this.validateReservationState(
                booking,
                new Date(),
            );

            return {
                checkoutIntent: existingIntent,

                alreadyClaimed: true,
            };
        }

        // ========================================
        // DETECT INCONSISTENT CHECKOUT REFERENCE
        // ========================================

        if (
            LiveSessionBookingPolicy.hasCheckoutIntent(
                booking,
            )
        ) {

            throw new AppError(
                "Booking checkout reference is inconsistent",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        // ========================================
        // VALIDATE NEW CHECKOUT ELIGIBILITY
        // ========================================

        const now = new Date();

        if (
            !LiveSessionBookingPolicy.canClaimCheckout(
                booking,
                now,
            )
        ) {

            throw new AppError(
                "Reservation is not eligible for checkout",
                HttpStatusCode.CONFLICT,
            );
        }

        const reservationExpiresAt =
            booking.reservationExpiresAt;

        if (!reservationExpiresAt) {

            throw new AppError(
                "Reservation expiration time is missing",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        // ========================================
        // VALIDATE PRICING SNAPSHOT
        // ========================================

        LiveSessionCheckoutIntentPolicy.validatePricing(
            booking.amount,
            booking.currency,
        );

        // ========================================
        // PREPARE CHECKOUT INTENT
        // ========================================

        const checkoutIntent: LiveSessionCheckoutIntent = {
            bookingId: input.bookingId,

            liveSessionId:
                booking.liveSessionId,

            userId: input.userId,

            reservationAttemptId:
                input.reservationAttemptId,

            amount: booking.amount,

            currency: booking.currency,

            reservationExpiresAt,

            receipt:
                LiveSessionCheckoutIntentPolicy.generateReceipt(
                    input.reservationAttemptId,
                ),

            status:
                LiveSessionCheckoutIntentStatus.CLAIMED,

            createdAt: now,

            updatedAt: now,
        };

        // ========================================
        // GENERATE CHECKOUT DOCUMENT
        // ========================================

        const checkoutDocument =
            new LiveSessionCheckoutIntentModel(
                LiveSessionCheckoutIntentPersistenceMapper.toPersistence(
                    checkoutIntent,
                ),
            );

        // ========================================
        // ATOMICALLY CLAIM THE BOOKING
        // ========================================

        const claimedBooking =
            await LiveSessionBookingModel.findOneAndUpdate(
                {
                    _id: input.bookingId,

                    userId: input.userId,

                    liveSessionId:
                        booking.liveSessionId,

                    reservationAttemptId:
                        input.reservationAttemptId,

                    status:
                        LiveSessionBookingStatus.RESERVED,

                    amount: booking.amount,

                    currency: booking.currency,

                    reservationExpiresAt: {
                        $eq: reservationExpiresAt,

                        $gt: new Date(),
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
                        checkoutIntentId:
                            checkoutDocument._id,
                    },
                },
                {
                    new: true,

                    runValidators: true,

                    session,
                },
            );

        if (!claimedBooking) {

            throw new AppError(
                "Reservation state has changed. Please refresh and retry",
                HttpStatusCode.CONFLICT,
            );
        }

        // ========================================
        // PERSIST CHECKOUT INTENT
        // ========================================

        await checkoutDocument.save({
            session,
        });

        return {
            checkoutIntent:
                LiveSessionCheckoutIntentPersistenceMapper.toDomain(
                    checkoutDocument,
                ),

            alreadyClaimed: false,
        };
    }

    // ============================================
    // VALIDATE RESERVATION STATE
    // ============================================

    private validateReservationState(
        booking: LiveSessionBooking,
        now: Date,
    ): void {

        if (
            booking.status !==
            LiveSessionBookingStatus.RESERVED
        ) {

            throw new AppError(
                "Only active reservations are eligible for checkout",
                HttpStatusCode.CONFLICT,
            );
        }

        if (
            !LiveSessionBookingPolicy.isUnpaidBooking(
                booking,
            )
        ) {

            throw new AppError(
                "A payment is already associated with this booking",
                HttpStatusCode.CONFLICT,
            );
        }

        if (
            LiveSessionBookingPolicy.isReservationExpired(
                booking,
                now,
            )
        ) {

            throw new AppError(
                "Reservation has expired",
                HttpStatusCode.CONFLICT,
            );
        }
    }

    // ============================================
    // VALIDATE EXISTING CHECKOUT INTENT
    // ============================================

    private validateExistingIntent(
        booking: LiveSessionBooking,
        checkoutIntent: LiveSessionCheckoutIntent,
    ): void {

        if (
            !booking.bookingId ||

            !booking.checkoutIntentId ||

            !checkoutIntent.checkoutIntentId ||

            booking.checkoutIntentId !==
                checkoutIntent.checkoutIntentId ||

            booking.bookingId !==
                checkoutIntent.bookingId ||

            booking.liveSessionId !==
                checkoutIntent.liveSessionId ||

            booking.userId !==
                checkoutIntent.userId ||

            booking.reservationAttemptId !==
                checkoutIntent.reservationAttemptId ||

            booking.amount !==
                checkoutIntent.amount ||

            booking.currency !==
                checkoutIntent.currency ||

            booking.reservationExpiresAt?.getTime() !==
                checkoutIntent.reservationExpiresAt.getTime()
        ) {

            throw new AppError(
                "Existing checkout intent does not match the booking",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        LiveSessionCheckoutIntentPolicy.validateReceipt(
            checkoutIntent.receipt,
            checkoutIntent.reservationAttemptId,
        );
    }

    // ============================================
    // VALIDATE SESSION ELIGIBILITY
    // ============================================

    private async validateSessionEligibility(
        booking: LiveSessionBooking,
        session: ClientSession,
    ): Promise<void> {

        const liveSession =
            await LiveSessionModel.findById(
                booking.liveSessionId,
            ).session(session);

        if (!liveSession) {

            throw new AppError(
                "Associated live session not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        if (
            liveSession.status !==
                LiveSessionStatus.SCHEDULED ||

            liveSession.scheduledStartAt.getTime() <=
                Date.now()
        ) {

            throw new AppError(
                "Live session is no longer available for checkout",
                HttpStatusCode.CONFLICT,
            );
        }

        const teacherId =
            liveSession.teacherId.toString();

        if (teacherId === booking.userId) {

            throw new AppError(
                "Teachers cannot book their own live sessions",
                HttpStatusCode.FORBIDDEN,
            );
        }

        await this.validateLearner(
            booking.userId,
            session,
        );

        await this.validateTeacher(
            teacherId,
            session,
        );

        await this.validateCategory(
            liveSession.categoryId.toString(),
            session,
        );
    }

    // ============================================
    // VALIDATE LEARNER
    // ============================================

    private async validateLearner(
        userId: string,
        session: ClientSession,
    ): Promise<void> {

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
                "Learner account is not eligible for checkout",
                HttpStatusCode.FORBIDDEN,
            );
        }
    }

    // ============================================
    // VALIDATE TEACHER
    // ============================================

    private async validateTeacher(
        teacherId: string,
        session: ClientSession,
    ): Promise<void> {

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
    // VALIDATE CATEGORY
    // ============================================

    private async validateCategory(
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

    // ============================================
    // VALIDATE INPUT
    // ============================================

    private validateInput(
        input: ClaimLiveSessionCheckoutInput,
    ): void {

        if (
            typeof input.bookingId !== "string" ||

            typeof input.userId !== "string" ||

            !MONGO_ID_PATTERN.test(input.bookingId) ||

            !MONGO_ID_PATTERN.test(input.userId)
        ) {

            throw new AppError(
                "Invalid resource identity",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            typeof input.reservationAttemptId !== "string" ||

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
        input: ClaimLiveSessionCheckoutInput,
    ): ClaimLiveSessionCheckoutInput {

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