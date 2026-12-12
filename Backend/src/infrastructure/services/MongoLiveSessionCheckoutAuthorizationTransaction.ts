import mongoose, { ClientSession } from "mongoose";

import {
    AuthorizeLiveSessionCheckoutInput,
    AuthorizeLiveSessionCheckoutResult,
    ILiveSessionCheckoutAuthorizationTransaction,
} from "../../application/interfaces/services/ILiveSessionCheckoutAuthorizationTransaction";

import { LiveSessionBooking } from "../../domain/entities/LiveSessionBooking";
import { LiveSessionCheckoutIntent } from "../../domain/entities/LiveSessionCheckoutIntent";

import { LiveSessionBookingPolicy } from "../../domain/policies/LiveSessionBookingPolicy";
import { LiveSessionCheckoutIntentPolicy } from "../../domain/policies/LiveSessionCheckoutIntentPolicy";
import { LiveSessionPolicy } from "../../domain/policies/LiveSessionPolicy";

import { LiveSessionBookingStatus } from "../../shared/enums/LiveSessionBookingStatus";
import { LiveSessionCheckoutIntentStatus } from "../../shared/enums/LiveSessionCheckoutIntentStatus";
import { LiveSessionStatus } from "../../shared/enums/LiveSessionStatus";
import { UserRole } from "../../shared/enums/UserRole";
import { UserStatus } from "../../shared/enums/UserStatus";
import { CategoryStatus } from "../../shared/enums/CategoryStatus";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

import { LiveSessionCheckoutIntentModel } from "../database/models/LiveSessionCheckoutIntentModel";
import { LiveSessionBookingModel } from "../database/models/LiveSessionBookingModel";
import { LiveSessionModel } from "../database/models/LiveSessionModel";
import { UserModel } from "../database/models/UserModel";
import { CategoryModel } from "../database/models/CategoryModel";

import { LiveSessionBookingPersistenceMapper } from "../mappers/LiveSessionBookingPersistenceMapper";
import { LiveSessionCheckoutIntentPersistenceMapper } from "../mappers/LiveSessionCheckoutIntentPersistenceMapper";

import { AppError } from "../../shared/errors/AppError";

const MONGO_ID_PATTERN =
    /^[a-fA-F0-9]{24}$/;

export class MongoLiveSessionCheckoutAuthorizationTransaction
    implements ILiveSessionCheckoutAuthorizationTransaction
{
    async execute(
        input: AuthorizeLiveSessionCheckoutInput,
    ): Promise<AuthorizeLiveSessionCheckoutResult> {

        this.validateInput(input);

        const normalizedInput =
            this.normalizeInput(input);

        const session =
            await mongoose.startSession();

        try {

            return await session.withTransaction(
                async () =>
                    this.authorizeWithinTransaction(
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

    private async authorizeWithinTransaction(
        input: AuthorizeLiveSessionCheckoutInput,
        session: ClientSession,
    ): Promise<AuthorizeLiveSessionCheckoutResult> {

        // ========================================
        // FIND OWNED CHECKOUT INTENT
        // ========================================

        const intentDocument =
            await LiveSessionCheckoutIntentModel.findOne({
                _id: input.checkoutIntentId,

                userId: input.userId,
            }).session(session);

        if (!intentDocument) {

            throw new AppError(
                "Live session checkout intent not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        const checkoutIntent =
            LiveSessionCheckoutIntentPersistenceMapper.toDomain(
                intentDocument,
            );

        // ========================================
        // CHECK CURRENT GATEWAY AUTHORIZATION
        // ========================================

        if (
            checkoutIntent.status !==
            LiveSessionCheckoutIntentStatus.CLAIMED
        ) {

            return {
                checkoutIntent,

                authorized: false,
            };
        }

        if (
            !LiveSessionCheckoutIntentPolicy.canStartGatewayRequest(
                checkoutIntent,
                new Date(),
            )
        ) {

            throw new AppError(
                "Checkout is not eligible for gateway authorization",
                HttpStatusCode.CONFLICT,
            );
        }

        // ========================================
        // VALIDATE CHECKOUT PRICING AND RECEIPT
        // ========================================

        LiveSessionCheckoutIntentPolicy.validatePricing(
            checkoutIntent.amount,
            checkoutIntent.currency,
        );

        LiveSessionCheckoutIntentPolicy.validateReceipt(
            checkoutIntent.receipt,
            checkoutIntent.reservationAttemptId,
        );

        // ========================================
        // FIND ASSOCIATED BOOKING
        // ========================================

        const bookingDocument =
            await LiveSessionBookingModel.findOne({
                _id: checkoutIntent.bookingId,

                userId: input.userId,
            }).session(session);

        if (!bookingDocument) {

            throw new AppError(
                "Associated checkout booking was not found",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        const booking =
            LiveSessionBookingPersistenceMapper.toDomain(
                bookingDocument,
            );

        // ========================================
        // VALIDATE BOOKING CONSISTENCY
        // ========================================

        this.validateBookingConsistency(
            booking,
            checkoutIntent,
        );

        this.validateReservationState(
            booking,
            new Date(),
        );

        // ========================================
        // VALIDATE SESSION ELIGIBILITY
        // ========================================

        await this.validateSessionEligibility(
            booking,
            session,
        );

        // ========================================
        // RECHECK EXPIRATION
        // ========================================

        const now = new Date();

        this.validateReservationState(
            booking,
            now,
        );

        if (
            !LiveSessionCheckoutIntentPolicy.canStartGatewayRequest(
                checkoutIntent,
                now,
            )
        ) {

            throw new AppError(
                "Checkout authorization period has expired",
                HttpStatusCode.CONFLICT,
            );
        }

        // ========================================
        // COORDINATE WITH BOOKING LIFECYCLE
        // ========================================

        const nextBookingUpdatedAt =
            new Date(
                Math.max(
                    now.getTime(),
                    bookingDocument.updatedAt.getTime() + 1,
                ),
            );

        const coordinatedBooking =
            await LiveSessionBookingModel.findOneAndUpdate(
                {
                    _id: checkoutIntent.bookingId,

                    userId: input.userId,

                    liveSessionId:
                        checkoutIntent.liveSessionId,

                    reservationAttemptId:
                        checkoutIntent.reservationAttemptId,

                    checkoutIntentId:
                        input.checkoutIntentId,

                    status:
                        LiveSessionBookingStatus.RESERVED,

                    amount:
                        checkoutIntent.amount,

                    currency:
                        checkoutIntent.currency,

                    reservationExpiresAt: {
                        $eq:
                            checkoutIntent.reservationExpiresAt,

                        $gt: new Date(),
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

                    updatedAt:
                        bookingDocument.updatedAt,
                },
                {
                    $set: {
                        updatedAt:
                            nextBookingUpdatedAt,
                    },
                },
                {
                    new: true,

                    timestamps: false,

                    runValidators: true,

                    session,
                },
            );

        if (!coordinatedBooking) {

            throw new AppError(
                "Reservation state has changed before gateway authorization",
                HttpStatusCode.CONFLICT,
            );
        }

        // ========================================
        // ATOMICALLY AUTHORIZE GATEWAY REQUEST
        // ========================================

        const gatewayRequestStartedAt =
            new Date();

        const authorizedIntent =
            await LiveSessionCheckoutIntentModel.findOneAndUpdate(
                {
                    _id: input.checkoutIntentId,

                    userId: input.userId,

                    bookingId:
                        checkoutIntent.bookingId,

                    liveSessionId:
                        checkoutIntent.liveSessionId,

                    reservationAttemptId:
                        checkoutIntent.reservationAttemptId,

                    status:
                        LiveSessionCheckoutIntentStatus.CLAIMED,

                    amount:
                        checkoutIntent.amount,

                    currency:
                        checkoutIntent.currency,

                    receipt:
                        checkoutIntent.receipt,

                    reservationExpiresAt: {
                        $eq:
                            checkoutIntent.reservationExpiresAt,

                        $gt:
                            gatewayRequestStartedAt,
                    },

                    gatewayRequestStartedAt: {
                        $exists: false,
                    },

                    razorpayOrderId: {
                        $exists: false,
                    },

                    paymentId: {
                        $exists: false,
                    },
                },
                {
                    $set: {
                        status:
                            LiveSessionCheckoutIntentStatus.CREATING,

                        gatewayRequestStartedAt,
                    },
                },
                {
                    new: true,

                    runValidators: true,

                    session,
                },
            );

        if (!authorizedIntent) {

            throw new AppError(
                "Checkout state has changed before gateway authorization",
                HttpStatusCode.CONFLICT,
            );
        }

        // ========================================
        // RETURN AUTHORIZATION RESULT
        // ========================================

        return {
            checkoutIntent:
                LiveSessionCheckoutIntentPersistenceMapper.toDomain(
                    authorizedIntent,
                ),

            authorized: true,
        };
    }

    // ============================================
    // VALIDATE BOOKING CONSISTENCY
    // ============================================

    private validateBookingConsistency(
        booking: LiveSessionBooking,
        checkoutIntent: LiveSessionCheckoutIntent,
    ): void {

        if (
            !booking.bookingId ||

            !booking.checkoutIntentId ||

            !checkoutIntent.checkoutIntentId ||

            booking.bookingId !==
                checkoutIntent.bookingId ||

            booking.checkoutIntentId !==
                checkoutIntent.checkoutIntentId ||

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
                "Checkout intent does not match its associated booking",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }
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
                "Only active reservations can authorize checkout",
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

        // ========================================
        // VALIDATE SEAT COUNTERS
        // ========================================

        LiveSessionPolicy.validateSeatCounters(
            liveSession.maxParticipants,
            liveSession.reservedSeats,
            liveSession.confirmedSeats,
        );

        if (liveSession.reservedSeats <= 0) {

            throw new AppError(
                "Associated live session has no reserved seats",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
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
        input: AuthorizeLiveSessionCheckoutInput,
    ): void {

        if (
            typeof input.checkoutIntentId !== "string" ||

            typeof input.userId !== "string" ||

            !MONGO_ID_PATTERN.test(
                input.checkoutIntentId,
            ) ||

            !MONGO_ID_PATTERN.test(
                input.userId,
            )
        ) {

            throw new AppError(
                "Invalid checkout authorization identity",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    // ============================================
    // NORMALIZE INPUT
    // ============================================

    private normalizeInput(
        input: AuthorizeLiveSessionCheckoutInput,
    ): AuthorizeLiveSessionCheckoutInput {

        return {
            checkoutIntentId:
                input.checkoutIntentId.toLowerCase(),

            userId:
                input.userId.toLowerCase(),
        };
    }
}