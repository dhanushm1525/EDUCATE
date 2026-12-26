import mongoose, { ClientSession, Types } from "mongoose";

import {
  ConfirmLiveSessionPaymentInput,
  ConfirmLiveSessionPaymentResult,
  ILiveSessionPaymentConfirmationTransaction,
} from "../../application/interfaces/services/ILiveSessionPaymentConfirmationTransaction";
import { IMongoTeacherEarningTransaction } from "./IMongoTeacherEarningTransaction";
import { PaymentStatus } from "../../domain/entities/Payment";
import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";
import { LiveSessionStatus } from "../../shared/enums/LiveSessionStatus";
import { LiveSessionBookingStatus } from "../../shared/enums/LiveSessionBookingStatus";
import { LiveSessionCheckoutIntentStatus } from "../../shared/enums/LiveSessionCheckoutIntentStatus";
import { EarningStatus } from "../../shared/enums/EarningStatus";
import { RefundStatus } from "../../shared/enums/RefundStatus";
import { RefundDestination } from "../../shared/enums/RefundDestination";
import { PaymentModel } from "../database/models/PaymentModel";
import { LiveSessionModel } from "../database/models/LiveSessionModel";
import { LiveSessionBookingModel } from "../database/models/LiveSessionBookingModel";
import { LiveSessionCheckoutIntentModel } from "../database/models/LiveSessionCheckoutIntentModel";
import { RefundModel } from "../database/models/RefundModel";
import { AppError } from "../../shared/errors/AppError";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

// ============================================
// LIVE SESSION PAYMENT CONFIRMATION TRANSACTION
// ============================================

export class MongoLiveSessionPaymentConfirmationTransaction
  implements ILiveSessionPaymentConfirmationTransaction {
  constructor(
    private readonly _teacherEarningTransaction: IMongoTeacherEarningTransaction,
  ) { }

  // ============================================
  // EXECUTE PAYMENT CONFIRMATION
  // ============================================

  async execute(
    input: ConfirmLiveSessionPaymentInput,
  ): Promise<ConfirmLiveSessionPaymentResult> {
    const session = await mongoose.startSession();

    try {
      return await session.withTransaction(
        async () => this.confirmWithinTransaction(input, session),
        {
          readConcern: { level: "snapshot" },
          writeConcern: { w: "majority" },
          readPreference: "primary",
        },
      );
    } finally {
      await session.endSession();
    }
  }

  // ============================================
  // CONFIRM WITHIN DATABASE TRANSACTION
  // ============================================

  private async confirmWithinTransaction(
    input: ConfirmLiveSessionPaymentInput,
    session: ClientSession,
  ): Promise<ConfirmLiveSessionPaymentResult> {
    // ============================================
    // VALIDATE LOCAL PAYMENT
    // ============================================

    const payment = await PaymentModel.findOne({
      _id: input.paymentRecordId,
      userId: input.userId,
      sourceType: RevenueSourceType.LIVE_CLASS,
      razorpayOrderId: input.razorpayOrderId,
    }).session(session);

    if (
      !payment ||
      !payment.bookingId ||
      !payment.liveSessionId ||
      !payment.reservationAttemptId
    ) {
      throw new AppError(
        "Live session payment not found",
        HttpStatusCode.NOT_FOUND,
      );
    }

    // ============================================
    // VALIDATE PAYMENT DETAILS
    // ============================================

    if (
      payment.amount !== input.amount ||
      payment.currency !== input.currency ||
      input.currency !== "INR" ||
      !Number.isSafeInteger(input.amount) ||
      input.amount <= 0 ||
      payment.sourceId?.toString() !== payment.liveSessionId.toString()
    ) {
      throw new AppError(
        "Payment details do not match",
        HttpStatusCode.CONFLICT,
      );
    }

    if (
      payment.razorpayPaymentId &&
      payment.razorpayPaymentId !== input.razorpayPaymentId
    ) {
      throw new AppError(
        "Payment is linked to another gateway payment",
        HttpStatusCode.CONFLICT,
      );
    }

    const paymentId = payment._id.toString();
    const bookingId = payment.bookingId.toString();
    const liveSessionId = payment.liveSessionId.toString();
    const refundRequestId = `live-session-unfulfilled:${paymentId}`;

    // ============================================
    // FIND ASSOCIATED CHECKOUT INTENT
    // ============================================

    const checkoutIntent = await LiveSessionCheckoutIntentModel.findOne({
      paymentId,
      bookingId,
      liveSessionId,
      userId: input.userId,
      reservationAttemptId: payment.reservationAttemptId,
      razorpayOrderId: payment.razorpayOrderId,
      amount: payment.amount,
      currency: payment.currency,
    }).session(session);

    if (!checkoutIntent) {
      throw new AppError(
        "Associated checkout intent not found",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // FIND MATCHING BOOKING ATTEMPT
    // ============================================

    const booking = await LiveSessionBookingModel.findOne({
      _id: bookingId,
      liveSessionId,
      userId: input.userId,
      reservationAttemptId: payment.reservationAttemptId,
      checkoutIntentId: checkoutIntent._id,
      amount: payment.amount,
      currency: payment.currency,
    }).session(session);

    // ============================================
    // HANDLE ALREADY PROCESSED PAYMENT
    // ============================================

    if (
      payment.status === PaymentStatus.PAID ||
      payment.status === PaymentStatus.REFUNDED
    ) {
      if (
        payment.razorpayPaymentId !== input.razorpayPaymentId ||
        !payment.paidAt ||
        checkoutIntent.status !== LiveSessionCheckoutIntentStatus.COMPLETED
      ) {
        throw new AppError(
          "Inconsistent completed payment",
          HttpStatusCode.CONFLICT,
        );
      }

      // ============================================
      // FIND EXISTING REFUND RECORDS
      // ============================================

      const existingRefunds = await RefundModel.find({ paymentId })
        .limit(2)
        .session(session);

      if (existingRefunds.length > 1) {
        throw new AppError(
          "Multiple refunds exist for this payment",
          HttpStatusCode.CONFLICT,
        );
      }

      const existingRefund = existingRefunds[0];

      // ============================================
      // HANDLE EXISTING REFUNDED PAYMENT
      // ============================================

      if (existingRefund) {
        const isUnfulfilledRefund = existingRefund.requestId === refundRequestId;
        const isCancellationRefund =
          existingRefund.requestId === `live-session-cancelled:${paymentId}`;
        const isRefundProcessed = existingRefund.status === RefundStatus.PROCESSED;

        if (
          (!isUnfulfilledRefund && !isCancellationRefund) ||
          existingRefund.userId.toString() !== input.userId ||
          existingRefund.amount !== payment.amount ||
          existingRefund.currency !== payment.currency ||
          isRefundProcessed !== (payment.status === PaymentStatus.REFUNDED)
        ) {
          throw new AppError(
            "Inconsistent payment refund details",
            HttpStatusCode.CONFLICT,
          );
        }

        // ============================================
        // VALIDATE BOOKING REFUND STATE
        // ============================================

        const expectedBookingStatus = isRefundProcessed
          ? LiveSessionBookingStatus.REFUNDED
          : LiveSessionBookingStatus.REFUND_PENDING;

        if (
          (isCancellationRefund && !booking) ||
          (booking &&
            (booking.status !== expectedBookingStatus ||
              booking.paymentId?.toString() !== paymentId ||
              Boolean(booking.bookedAt) !== isCancellationRefund ||
              (isRefundProcessed && !booking.refundedAt)))
        ) {
          throw new AppError(
            "Inconsistent booking refund state",
            HttpStatusCode.CONFLICT,
          );
        }

        // ============================================
        // RESOLVE EXISTING REFUND DESTINATION
        // ============================================

        const refundDestination =
          existingRefund.destination ?? RefundDestination.RAZORPAY;

        if (
          refundDestination !== RefundDestination.RAZORPAY &&
          refundDestination !== RefundDestination.STUDENT_WALLET
        ) {
          throw new AppError(
            "Invalid existing refund destination",
            HttpStatusCode.CONFLICT,
          );
        }

        // ============================================
        // VALIDATE WALLET REFUND REFERENCE
        // ============================================

        if (refundDestination === RefundDestination.STUDENT_WALLET) {
          if (
            existingRefund.razorpayRefundId != null ||
            (isRefundProcessed && !existingRefund.walletTransactionId) ||
            (!isRefundProcessed && existingRefund.walletTransactionId != null)
          ) {
            throw new AppError(
              "Inconsistent wallet refund details",
              HttpStatusCode.CONFLICT,
            );
          }
        }

        // ============================================
        // VALIDATE RAZORPAY REFUND REFERENCE
        // ============================================

        if (refundDestination === RefundDestination.RAZORPAY) {
          if (
            existingRefund.walletTransactionId != null ||
            (isRefundProcessed && !existingRefund.razorpayRefundId)
          ) {
            throw new AppError(
              "Inconsistent gateway refund details",
              HttpStatusCode.CONFLICT,
            );
          }
        }

        // ============================================
        // VALIDATE PROCESSED REFUND TIMESTAMP
        // ============================================

        if (isRefundProcessed && !existingRefund.processedAt) {
          throw new AppError(
            "Incomplete processed refund details",
            HttpStatusCode.CONFLICT,
          );
        }

        return {
          outcome: isRefundProcessed ? "refunded" : "refund_pending",
          paymentId,
          bookingId,
          liveSessionId,
          refundId: existingRefund._id.toString(),
          refundStatus: existingRefund.status,
          alreadyProcessed: true,
        };
      }

      // ============================================
      // HANDLE EXISTING CONFIRMED BOOKING
      // ============================================

      if (
        payment.status === PaymentStatus.PAID &&
        booking &&
        booking.status === LiveSessionBookingStatus.CONFIRMED &&
        booking.paymentId?.toString() === paymentId &&
        booking.bookedAt
      ) {
        return {
          outcome: "confirmed",
          paymentId,
          bookingId,
          liveSessionId,
          alreadyProcessed: true,
        };
      }

      throw new AppError(
        "Completed payment requires investigation",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // VALIDATE PAYMENT AND CHECKOUT STATE
    // ============================================

    if (
      payment.status !== PaymentStatus.CREATED &&
      payment.status !== PaymentStatus.PROCESSING
    ) {
      throw new AppError(
        "Payment is not eligible for confirmation",
        HttpStatusCode.CONFLICT,
      );
    }

    if (
      checkoutIntent.status !== LiveSessionCheckoutIntentStatus.ORDER_CREATED
    ) {
      throw new AppError(
        "Checkout is not eligible for confirmation",
        HttpStatusCode.CONFLICT,
      );
    }

    if (
      booking &&
      (booking.paymentId ||
        booking.bookedAt ||
        (booking.status !== LiveSessionBookingStatus.RESERVED &&
          booking.status !== LiveSessionBookingStatus.EXPIRED &&
          booking.status !== LiveSessionBookingStatus.CANCELLED))
    ) {
      throw new AppError(
        "Booking has an inconsistent payment state",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // FIND LIVE SESSION
    // ============================================

    const liveSession = await LiveSessionModel.findById(liveSessionId).session(
      session,
    );
    const now = new Date();

    // ============================================
    // CHECK WHETHER BOOKING CAN BE CONFIRMED
    // ============================================

    const canConfirm = Boolean(
      booking &&
      booking.status === LiveSessionBookingStatus.RESERVED &&
      booking.reservationExpiresAt &&
      booking.reservationExpiresAt.getTime() > now.getTime() &&
      checkoutIntent.reservationExpiresAt.getTime() > now.getTime() &&
      liveSession &&
      liveSession.status === LiveSessionStatus.SCHEDULED &&
      liveSession.scheduledStartAt.getTime() > now.getTime() &&
      liveSession.teacherId.toString() !== input.userId,
    );

    // ============================================
    // RELEASE OR CONVERT RESERVED SEAT
    // ============================================

    if (booking && booking.status === LiveSessionBookingStatus.RESERVED) {
      if (
        !liveSession ||
        !Number.isSafeInteger(liveSession.reservedSeats) ||
        !Number.isSafeInteger(liveSession.confirmedSeats) ||
        liveSession.reservedSeats <= 0 ||
        liveSession.confirmedSeats < 0 ||
        liveSession.reservedSeats + liveSession.confirmedSeats >
        liveSession.maxParticipants
      ) {
        throw new AppError(
          "Invalid live session seat counters",
          HttpStatusCode.CONFLICT,
        );
      }

      const nextUpdatedAt = new Date(
        Math.max(Date.now(), liveSession.updatedAt.getTime() + 1),
      );

      const updatedSession = await LiveSessionModel.findOneAndUpdate(
        {
          _id: liveSessionId,
          updatedAt: liveSession.updatedAt,
          reservedSeats: liveSession.reservedSeats,
          confirmedSeats: liveSession.confirmedSeats,
        },
        {
          $inc: {
            reservedSeats: -1,
            confirmedSeats: canConfirm ? 1 : 0,
          },
          $set: { updatedAt: nextUpdatedAt },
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
          "Unable to update live session seats",
          HttpStatusCode.CONFLICT,
        );
      }
    }

    // ============================================
    // RECORD CAPTURED PAYMENT
    // ============================================

    payment.razorpayPaymentId = input.razorpayPaymentId;
    payment.status = PaymentStatus.PAID;
    payment.paidAt = now;
    payment.failureReason = undefined;

    await payment.save({ session });

    // ============================================
    // CONFIRM BOOKING
    // ============================================

    if (canConfirm && booking && liveSession) {
      booking.paymentId = new Types.ObjectId(paymentId);
      booking.status = LiveSessionBookingStatus.CONFIRMED;
      booking.bookedAt = now;

      await booking.save({ session });

      // ============================================
      // RECORD PENDING TEACHER EARNINGS
      // ============================================

      await this._teacherEarningTransaction.execute(
        {
          paymentId,
          sourceType: RevenueSourceType.LIVE_CLASS,
          sourceId: liveSessionId,
          teacherId: liveSession.teacherId.toString(),
          learnerId: input.userId,
          grossAmount: payment.amount,
          currency: payment.currency,
          status: EarningStatus.PENDING,
        },
        session,
      );

      // ============================================
      // COMPLETE CHECKOUT
      // ============================================

      checkoutIntent.status = LiveSessionCheckoutIntentStatus.COMPLETED;
      checkoutIntent.completedAt = now;

      await checkoutIntent.save({ session });

      return {
        outcome: "confirmed",
        paymentId,
        bookingId,
        liveSessionId,
        alreadyProcessed: false,
      };
    }

    // ============================================
    // CAPTURED PAYMENT WITHOUT VALID RESERVATION
    // ============================================

    if (booking) {
      booking.paymentId = new Types.ObjectId(paymentId);
      booking.status = LiveSessionBookingStatus.REFUND_PENDING;

      await booking.save({ session });
    }

    // ============================================
    // CREATE AUTOMATIC WALLET REFUND REQUEST
    // ============================================

    const [refund] = await RefundModel.create(
      [
        {
          paymentId,
          userId: input.userId,
          requestId: refundRequestId,
          destination: RefundDestination.STUDENT_WALLET,
          amount: payment.amount,
          currency: "INR",
          reason:
            "Automatic refund requested because the live session reservation could not be fulfilled",
          status: RefundStatus.REQUESTED,
          requestedBy: input.userId,
          requestedAt: now,
        },
      ],
      { session },
    );

    // ============================================
    // COMPLETE CHECKOUT PROCESSING
    // ============================================

    checkoutIntent.status = LiveSessionCheckoutIntentStatus.COMPLETED;
    checkoutIntent.completedAt = now;

    await checkoutIntent.save({ session });

    // ============================================
    // RETURN PENDING REFUND RESULT
    // ============================================

    return {
      outcome: "refund_pending",
      paymentId,
      bookingId,
      liveSessionId,
      refundId: refund._id.toString(),
      refundStatus: refund.status,
      alreadyProcessed: false,
    };
  }
}