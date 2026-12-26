import mongoose, {
  ClientSession,
  Types,
} from "mongoose";

import {
  CancelLiveSessionInput,
  CancelLiveSessionResult,
  ILiveSessionCancellationTransaction,
} from "../../application/interfaces/services/ILiveSessionCancellationTransaction";

import { IMongoTeacherEarningTransaction } from "./IMongoTeacherEarningTransaction";

import { LiveSessionCancellationPolicy } from "../../domain/policies/LiveSessionCancellationPolicy";
import { LiveSessionPolicy } from "../../domain/policies/LiveSessionPolicy";

import { PaymentStatus } from "../../domain/entities/Payment";

import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";
import { RefundStatus } from "../../shared/enums/RefundStatus";
import { RefundDestination } from "../../shared/enums/RefundDestination";
import { LiveSessionStatus } from "../../shared/enums/LiveSessionStatus";
import { LiveSessionBookingStatus } from "../../shared/enums/LiveSessionBookingStatus";

import { LiveSessionModel } from "../database/models/LiveSessionModel";
import { LiveSessionBookingModel } from "../database/models/LiveSessionBookingModel";
import { PaymentModel } from "../database/models/PaymentModel";
import { RefundModel } from "../database/models/RefundModel";

import { LiveSessionPersistenceMapper } from "../mappers/LiveSessionPersistenceMapper";
import { LiveSessionBookingPersistenceMapper } from "../mappers/LiveSessionBookingPersistenceMapper";

import { AppError } from "../../shared/errors/AppError";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

// ============================================
// LIVE SESSION CANCELLATION TRANSACTION
// ============================================

export class MongoLiveSessionCancellationTransaction
  implements ILiveSessionCancellationTransaction {
  constructor(
    private readonly _teacherEarningTransaction:
      IMongoTeacherEarningTransaction,
  ) { }

  // ============================================
  // EXECUTE LIVE SESSION CANCELLATION
  // ============================================

  async execute(
    input: CancelLiveSessionInput,
  ): Promise<CancelLiveSessionResult> {
    const mongoIdPattern =
      /^[a-fA-F0-9]{24}$/;

    if (
      !mongoIdPattern.test(
        input.liveSessionId,
      ) ||
      !mongoIdPattern.test(
        input.teacherId,
      )
    ) {
      throw new AppError(
        "Invalid live session cancellation identity",

        HttpStatusCode.BAD_REQUEST,
      );
    }

    try {
      LiveSessionCancellationPolicy.validateReason(
        input.reason,
      );
    } catch (error: unknown) {
      throw new AppError(
        error instanceof Error
          ? error.message
          : "Invalid cancellation reason",

        HttpStatusCode.BAD_REQUEST,
      );
    }

    const normalizedInput:
      CancelLiveSessionInput = {
      liveSessionId:
        input.liveSessionId.toLowerCase(),

      teacherId:
        input.teacherId.toLowerCase(),

      reason:
        input.reason.trim(),
    };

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
  // CANCEL SESSION WITHIN TRANSACTION
  // ============================================

  private async cancelWithinTransaction(
    input: CancelLiveSessionInput,

    session: ClientSession,
  ): Promise<CancelLiveSessionResult> {
    // ============================================
    // FIND OWNED LIVE SESSION
    // ============================================

    const liveSession =
      await LiveSessionModel.findOne({
        _id: input.liveSessionId,

        teacherId: input.teacherId,
      }).session(session);

    if (!liveSession) {
      throw new AppError(
        "Live session not found",

        HttpStatusCode.NOT_FOUND,
      );
    }

    // ============================================
    // HANDLE REPEATED CANCELLATION
    // ============================================

    if (
      liveSession.status ===
      LiveSessionStatus.CANCELLED
    ) {
      const refundIds =
        await this.getExistingRefundIds(
          input,

          session,
        );

      return {
        liveSessionId:
          input.liveSessionId,

        refundIds,

        alreadyCancelled: true,
      };
    }

    // ============================================
    // VALIDATE TEACHER CANCELLATION POLICY
    // ============================================

    const domainSession =
      LiveSessionPersistenceMapper.toDomain(
        liveSession,
      );

    if (
      !LiveSessionCancellationPolicy.canTeacherCancel(
        domainSession,

        input.teacherId,
      )
    ) {
      throw new AppError(
        "Live session cannot be cancelled",

        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // PREVENT CANCELLATION AFTER EARNINGS RELEASE
    // ============================================

    if (liveSession.earningsReleasedAt) {
      throw new AppError(
        "Session earnings have already been released",

        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // VALIDATE SEAT COUNTERS
    // ============================================

    try {
      LiveSessionPolicy.validateSeatCounters(
        liveSession.maxParticipants,

        liveSession.reservedSeats,

        liveSession.confirmedSeats,
      );
    } catch (error: unknown) {
      throw new AppError(
        error instanceof Error
          ? error.message
          : "Invalid session seat counters",

        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // FIND ACTIVE BOOKINGS
    // ============================================

    const bookings =
      await LiveSessionBookingModel.find({
        liveSessionId:
          liveSession._id,

        status: {
          $in: [
            LiveSessionBookingStatus.RESERVED,

            LiveSessionBookingStatus.CONFIRMED,
          ],
        },
      }).session(session);

    // ============================================
    // COUNT RESERVED BOOKINGS
    // ============================================

    const reservedCount =
      bookings.filter(
        (booking) =>
          booking.status ===
          LiveSessionBookingStatus.RESERVED,
      ).length;

    // ============================================
    // COUNT CONFIRMED BOOKINGS
    // ============================================

    const confirmedCount =
      bookings.filter(
        (booking) =>
          booking.status ===
          LiveSessionBookingStatus.CONFIRMED,
      ).length;

    // ============================================
    // VERIFY BOOKING COUNTER CONSISTENCY
    // ============================================

    if (
      reservedCount !==
      liveSession.reservedSeats ||
      confirmedCount !==
      liveSession.confirmedSeats
    ) {
      throw new AppError(
        "Live session booking counters are inconsistent",

        HttpStatusCode.CONFLICT,
      );
    }

    const now = new Date();

    const teacherObjectId =
      new Types.ObjectId(
        input.teacherId,
      );

    // ============================================
    // MARK LIVE SESSION AS CANCELLED
    // ============================================

    const nextUpdatedAt =
      new Date(
        Math.max(
          Date.now(),

          liveSession.updatedAt.getTime() +
          1,
        ),
      );

    const updatedSession =
      await LiveSessionModel.findOneAndUpdate(
        {
          _id: liveSession._id,

          teacherId:
            input.teacherId,

          status:
            liveSession.status,

          updatedAt:
            liveSession.updatedAt,

          reservedSeats:
            liveSession.reservedSeats,

          confirmedSeats:
            liveSession.confirmedSeats,
        },
        {
          $set: {
            status:
              LiveSessionStatus.CANCELLED,

            reservedSeats: 0,

            confirmedSeats: 0,

            cancelledAt: now,

            cancelledBy:
              teacherObjectId,

            cancellationReason:
              input.reason,

            updatedAt:
              nextUpdatedAt,

            ...(
              liveSession.status ===
                LiveSessionStatus.LIVE
                ? {
                  endedAt:
                    now,
                }
                : {}
            ),
          },
        },
        {
          returnDocument: "after",

          runValidators: true,

          timestamps: false,

          session,
        },
      );

    if (!updatedSession) {
      throw new AppError(
        "Unable to cancel live session",

        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // CANCEL ATTACHED BOOKINGS
    // ============================================

    const refundIds: string[] = [];

    for (const booking of bookings) {
      // ============================================
      // CANCEL UNPAID RESERVATION
      // ============================================

      if (
        booking.status ===
        LiveSessionBookingStatus.RESERVED
      ) {
        if (
          booking.paymentId ||
          booking.bookedAt ||
          booking.refundedAt
        ) {
          throw new AppError(
            "Invalid unpaid reservation state",

            HttpStatusCode.CONFLICT,
          );
        }

        booking.status =
          LiveSessionBookingStatus.CANCELLED;

        booking.cancelledAt =
          now;

        booking.cancelledBy =
          teacherObjectId;

        booking.cancellationReason =
          input.reason;

        // Preserve checkout intent identity.
        // Late captured payments may still
        // require an automatic refund.

        await booking.save({
          session,
        });

        continue;
      }

      // ============================================
      // VALIDATE CONFIRMED BOOKING
      // ============================================

      const domainBooking =
        LiveSessionBookingPersistenceMapper.toDomain(
          booking,
        );

      if (
        !LiveSessionCancellationPolicy.requiresRefund(
          domainBooking,
        ) ||
        !booking.paymentId ||
        !booking.bookedAt ||
        booking.refundedAt
      ) {
        throw new AppError(
          "Invalid confirmed booking state",

          HttpStatusCode.CONFLICT,
        );
      }

      // ============================================
      // FIND ASSOCIATED PAYMENT
      // ============================================

      const payment =
        await PaymentModel.findOne({
          _id:
            booking.paymentId,

          userId:
            booking.userId,

          sourceType:
            RevenueSourceType.LIVE_CLASS,

          sourceId:
            liveSession._id,

          liveSessionId:
            liveSession._id,

          bookingId:
            booking._id,

          reservationAttemptId:
            booking.reservationAttemptId,
        }).session(session);

      // ============================================
      // VALIDATE PAYMENT DETAILS
      // ============================================

      if (
        !payment ||
        payment.status !==
        PaymentStatus.PAID ||
        !payment.paidAt ||
        !payment.razorpayPaymentId ||
        payment.amount !==
        booking.amount ||
        payment.currency !==
        booking.currency ||
        payment.currency !==
        "INR"
      ) {
        throw new AppError(
          "Invalid payment for confirmed booking",

          HttpStatusCode.CONFLICT,
        );
      }

      const paymentId =
        payment._id.toString();

      // ============================================
      // CALCULATE FULL REFUND AMOUNT
      // ============================================

      const refundAmount =
        LiveSessionCancellationPolicy.calculateFullRefundAmount(
          domainBooking,
        );

      // ============================================
      // PREVENT DUPLICATE REFUNDS
      // ============================================

      const existingRefund =
        await RefundModel.exists({
          paymentId:
            payment._id,
        }).session(session);

      if (existingRefund) {
        throw new AppError(
          "Refund already exists for confirmed booking",

          HttpStatusCode.CONFLICT,
        );
      }

      // ============================================
      // REVERSE PENDING TEACHER EARNING
      // ============================================

      await this._teacherEarningTransaction.reversePending(
        {
          paymentId,

          sourceType:
            RevenueSourceType.LIVE_CLASS,

          sourceId:
            input.liveSessionId,

          teacherId:
            input.teacherId,

          learnerId:
            booking.userId.toString(),

          grossAmount:
            payment.amount,

          currency:
            payment.currency,
        },

        session,
      );

      // ============================================
      // MARK BOOKING AS REFUND PENDING
      // ============================================

      booking.status =
        LiveSessionBookingStatus.REFUND_PENDING;

      booking.cancelledAt =
        now;

      booking.cancelledBy =
        teacherObjectId;

      booking.cancellationReason =
        input.reason;

      await booking.save({
        session,
      });

      // ============================================
      // CREATE FULL WALLET REFUND REQUEST
      // ============================================

      const [refund] =
        await RefundModel.create(
          [
            {
              paymentId:
                payment._id,

              userId:
                booking.userId,

              requestId:
                `live-session-cancelled:${paymentId}`,

              destination:
                RefundDestination.STUDENT_WALLET,

              amount:
                refundAmount,

              currency:
                "INR",

              reason:
                input.reason,

              status:
                RefundStatus.REQUESTED,

              requestedBy:
                teacherObjectId,

              requestedAt:
                now,
            },
          ],
          {
            session,
          },
        );

      // ============================================
      // COLLECT REFUND IDENTIFIERS
      // ============================================

      refundIds.push(
        refund._id.toString(),
      );
    }

    // ============================================
    // RETURN CANCELLATION RESULT
    // ============================================

    return {
      liveSessionId:
        input.liveSessionId,

      refundIds,

      alreadyCancelled: false,
    };
  }

  // ============================================
  // RETRIEVE EXISTING CANCELLATION REFUNDS
  // ============================================

  private async getExistingRefundIds(
    input: CancelLiveSessionInput,

    session: ClientSession,
  ): Promise<string[]> {
    const bookings =
      await LiveSessionBookingModel.find({
        liveSessionId:
          input.liveSessionId,

        cancelledBy:
          input.teacherId,

        bookedAt: {
          $type: "date",
        },

        status: {
          $in: [
            LiveSessionBookingStatus.REFUND_PENDING,

            LiveSessionBookingStatus.REFUNDED,
          ],
        },
      }).session(session);

    const requestIds: string[] = [];

    // ============================================
    // BUILD EXISTING REFUND REQUEST IDENTITIES
    // ============================================

    for (const booking of bookings) {
      if (!booking.paymentId) {
        throw new AppError(
          "Cancelled paid booking has no payment reference",

          HttpStatusCode.CONFLICT,
        );
      }

      requestIds.push(
        `live-session-cancelled:${booking.paymentId.toString()}`,
      );
    }

    if (requestIds.length === 0) {
      return [];
    }

    // ============================================
    // RETRIEVE EXISTING REFUND RECORDS
    // ============================================

    const refunds =
      await RefundModel.find({
        requestId: {
          $in: requestIds,
        },

        requestedBy:
          input.teacherId,
      }).session(session);

    // ============================================
    // VALIDATE EXISTING REFUND CONSISTENCY
    // ============================================

    if (
      refunds.length !==
      requestIds.length
    ) {
      throw new AppError(
        "Existing cancellation refund records are inconsistent",

        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // RETURN EXISTING REFUND IDENTIFIERS
    // ============================================

    return refunds.map(
      (refund) =>
        refund._id.toString(),
    );
  }
}