import mongoose, { ClientSession } from "mongoose";

import {
  FinalizeLiveSessionRefundInput,
  FinalizeLiveSessionRefundResult,
  ILiveSessionRefundFinalizationTransaction,
} from "../../application/interfaces/services/ILiveSessionRefundFinalizationTransaction";

import { IStudentWalletMutationTransaction } from "../../application/interfaces/services/IStudentWalletMutationTransaction";

import { IMongoTeacherEarningTransaction } from "./IMongoTeacherEarningTransaction";

import { PaymentStatus } from "../../domain/entities/Payment";

import { RefundStatus } from "../../shared/enums/RefundStatus";
import { RefundDestination } from "../../shared/enums/RefundDestination";
import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";
import { LiveSessionBookingStatus } from "../../shared/enums/LiveSessionBookingStatus";
import { EarningStatus } from "../../shared/enums/EarningStatus";
import { StudentWalletTransactionType } from "../../shared/enums/StudentWalletTransactionType";

import { RefundModel } from "../database/models/RefundModel";
import { PaymentModel } from "../database/models/PaymentModel";
import { LiveSessionBookingModel } from "../database/models/LiveSessionBookingModel";
import { TeacherEarningModel } from "../database/models/TeacherEarningModel";
import { StudentWalletTransactionModel } from "../database/models/StudentWalletTransactionModel";

import { AppError } from "../../shared/errors/AppError";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

// ============================================
// LIVE SESSION REFUND FINALIZATION TRANSACTION
// ============================================

export class MongoLiveSessionRefundFinalizationTransaction
  implements ILiveSessionRefundFinalizationTransaction {
  constructor(
    private readonly _teacherEarningTransaction:
      IMongoTeacherEarningTransaction,

    private readonly _studentWalletMutationTransaction:
      IStudentWalletMutationTransaction<ClientSession>,
  ) { }

  // ============================================
  // EXECUTE REFUND FINALIZATION
  // ============================================

  async execute(
    input: FinalizeLiveSessionRefundInput,
  ): Promise<FinalizeLiveSessionRefundResult> {
    if (
      !/^[a-fA-F0-9]{24}$/.test(
        input.refundId,
      )
    ) {
      throw new AppError(
        "Invalid refund identity",

        HttpStatusCode.BAD_REQUEST,
      );
    }

    // Gateway refunds require a successfully
    // processed external refund.

    if (
      input.destination !==
      RefundDestination.STUDENT_WALLET
    ) {
      if (
        !input.gatewayRefund ||
        input.gatewayRefund.status !==
        "processed"
      ) {
        throw new AppError(
          "Gateway refund has not been processed",

          HttpStatusCode.CONFLICT,
        );
      }
    }

    const session =
      await mongoose.startSession();

    try {
      return await session.withTransaction(
        async () =>
          this.finalizeWithinTransaction(
            input,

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
  // FINALIZE WITHIN DATABASE TRANSACTION
  // ============================================

  private async finalizeWithinTransaction(
    input: FinalizeLiveSessionRefundInput,

    session: ClientSession,
  ): Promise<FinalizeLiveSessionRefundResult> {
    // ============================================
    // FIND INTERNAL REFUND REQUEST
    // ============================================

    const refund =
      await RefundModel.findById(
        input.refundId,
      ).session(session);

    if (!refund) {
      throw new AppError(
        "Refund request not found",

        HttpStatusCode.NOT_FOUND,
      );
    }

    const refundId =
      refund._id.toString();

    // ============================================
    // VALIDATE REFUND DESTINATION
    // ============================================

    const destination =
      refund.destination ??
      RefundDestination.RAZORPAY;

    const requestedDestination =
      input.destination ??
      RefundDestination.RAZORPAY;

    if (
      destination !== requestedDestination
    ) {
      throw new AppError(
        "Refund destination does not match the original refund request",

        HttpStatusCode.CONFLICT,
      );
    }

    const isWalletRefund =
      destination ===
      RefundDestination.STUDENT_WALLET;

    // ============================================
    // PREVENT CROSS-DESTINATION REFUNDS
    // ============================================

    if (
      isWalletRefund &&
      refund.razorpayRefundId != null
    ) {
      throw new AppError(
        "Refund already contains a gateway refund reference",

        HttpStatusCode.CONFLICT,
      );
    }

    if (
      !isWalletRefund &&
      refund.walletTransactionId != null
    ) {
      throw new AppError(
        "Refund already contains a wallet transaction reference",

        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // FIND ASSOCIATED LIVE SESSION PAYMENT
    // ============================================

    const payment =
      await PaymentModel.findOne({
        _id: refund.paymentId,

        userId: refund.userId,

        sourceType:
          RevenueSourceType.LIVE_CLASS,
      }).session(session);

    if (
      !payment ||
      !payment.bookingId ||
      !payment.liveSessionId ||
      !payment.reservationAttemptId ||
      !payment.razorpayPaymentId ||
      !payment.paidAt
    ) {
      throw new AppError(
        "Associated live session payment not found",

        HttpStatusCode.CONFLICT,
      );
    }

    const paymentId =
      payment._id.toString();

    const bookingId =
      payment.bookingId.toString();

    const liveSessionId =
      payment.liveSessionId.toString();

    const userId =
      payment.userId.toString();

    // ============================================
    // VALIDATE FULL REFUND AMOUNT
    // ============================================

    if (
      !Number.isSafeInteger(refund.amount) ||
      refund.amount <= 0 ||
      refund.amount !== payment.amount ||
      refund.currency !== "INR" ||
      payment.currency !== refund.currency ||
      payment.sourceId?.toString() !==
      liveSessionId
    ) {
      throw new AppError(
        "Invalid full refund details",

        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // VALIDATE GATEWAY REFUND DETAILS
    // ============================================

    if (
      input.destination !==
      RefundDestination.STUDENT_WALLET
    ) {
      const gatewayRefund =
        input.gatewayRefund;

      const expectedReceipt =
        `ls_refund_${refundId.toLowerCase()}`;

      if (
        !gatewayRefund ||
        !/^rfnd_[a-zA-Z0-9]+$/.test(
          gatewayRefund.id,
        ) ||
        gatewayRefund.status !==
        "processed" ||
        gatewayRefund.paymentId !==
        payment.razorpayPaymentId ||
        gatewayRefund.amount !==
        refund.amount ||
        gatewayRefund.currency !==
        refund.currency ||
        gatewayRefund.receipt !==
        expectedReceipt ||
        (
          refund.razorpayRefundId !==
          undefined &&
          refund.razorpayRefundId !==
          gatewayRefund.id
        )
      ) {
        throw new AppError(
          "Gateway refund details do not match",

          HttpStatusCode.CONFLICT,
        );
      }
    }

    // ============================================
    // IDENTIFY UNFULFILLED PAYMENT REFUND
    // ============================================

    const isUnfulfilledPaymentRefund =
      refund.requestId ===
      `live-session-unfulfilled:${paymentId}`;

    // ============================================
    // FIND ASSOCIATED BOOKING ATTEMPT
    // ============================================

    const currentBooking =
      await LiveSessionBookingModel.findById(
        bookingId,
      ).session(session);

    const booking =
      currentBooking &&
        currentBooking.reservationAttemptId ===
        payment.reservationAttemptId
        ? currentBooking
        : null;

    // Never update a newer booking attempt.

    if (
      !booking &&
      !isUnfulfilledPaymentRefund
    ) {
      throw new AppError(
        "Associated booking attempt not found",

        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // VALIDATE BOOKING DETAILS
    // ============================================

    if (booking) {
      if (
        booking.userId.toString() !==
        userId ||
        booking.liveSessionId.toString() !==
        liveSessionId ||
        booking.paymentId?.toString() !==
        paymentId ||
        booking.amount !== payment.amount ||
        booking.currency !== payment.currency
      ) {
        throw new AppError(
          "Booking details do not match payment",

          HttpStatusCode.CONFLICT,
        );
      }

      if (
        isUnfulfilledPaymentRefund
          ? Boolean(booking.bookedAt)
          : !booking.bookedAt
      ) {
        throw new AppError(
          "Booking confirmation history is inconsistent",

          HttpStatusCode.CONFLICT,
        );
      }
    }

    // ============================================
    // FIND ASSOCIATED TEACHER EARNING
    // ============================================

    const earning =
      await TeacherEarningModel.findOne({
        paymentId: refund.paymentId,
      }).session(session);

    if (
      isUnfulfilledPaymentRefund &&
      earning
    ) {
      throw new AppError(
        "Unfulfilled payment has an unexpected teacher earning",

        HttpStatusCode.CONFLICT,
      );
    }

    if (
      !isUnfulfilledPaymentRefund &&
      !earning
    ) {
      throw new AppError(
        "Associated teacher earning not found",

        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // VALIDATE ASSOCIATED EARNING DETAILS
    // ============================================

    if (earning) {
      if (
        earning.sourceType !==
        RevenueSourceType.LIVE_CLASS ||
        earning.sourceId.toString() !==
        liveSessionId ||
        earning.learnerId.toString() !==
        userId ||
        earning.grossAmount !==
        payment.amount ||
        earning.currency !==
        payment.currency
      ) {
        throw new AppError(
          "Associated teacher earning details are inconsistent",

          HttpStatusCode.CONFLICT,
        );
      }
    }

    // ============================================
    // HANDLE ALREADY PROCESSED REFUND
    // ============================================

    if (
      refund.status ===
      RefundStatus.PROCESSED
    ) {
      if (
        !refund.processedAt ||
        payment.status !==
        PaymentStatus.REFUNDED ||
        (
          booking &&
          (
            booking.status !==
            LiveSessionBookingStatus.REFUNDED ||
            !booking.refundedAt
          )
        ) ||
        (
          earning &&
          earning.status !==
          EarningStatus.REVERSED
        )
      ) {
        throw new AppError(
          "Existing refund state is inconsistent",

          HttpStatusCode.CONFLICT,
        );
      }

      // ============================================
      // VALIDATE EXISTING WALLET REFUND
      // ============================================

      if (isWalletRefund) {
        if (!refund.walletTransactionId) {
          throw new AppError(
            "Processed refund has no wallet transaction reference",

            HttpStatusCode.CONFLICT,
          );
        }

        const existingWalletTransaction =
          await StudentWalletTransactionModel.findOne({
            _id: refund.walletTransactionId,

            userId,

            type:
              StudentWalletTransactionType.LIVE_SESSION_REFUND,

            referenceId: refundId,

            idempotencyKey:
              `${StudentWalletTransactionType.LIVE_SESSION_REFUND}:${refundId.toLowerCase()}`,

            amount: refund.amount,

            balanceChange: refund.amount,

            currency: refund.currency,
          }).session(session);

        if (!existingWalletTransaction) {
          throw new AppError(
            "Existing wallet refund transaction is inconsistent",

            HttpStatusCode.CONFLICT,
          );
        }
      } else {
        // ============================================
        // VALIDATE EXISTING GATEWAY REFUND
        // ============================================

        if (
          refund.razorpayRefundId !==
          input.gatewayRefund?.id
        ) {
          throw new AppError(
            "Existing gateway refund reference is inconsistent",

            HttpStatusCode.CONFLICT,
          );
        }
      }

      return {
        refundId,

        paymentId,

        bookingId,

        bookingUpdated: false,

        alreadyProcessed: true,

        walletTransactionId:
          refund.walletTransactionId?.toString(),
      };
    }

    // ============================================
    // VALIDATE REFUND STATUS
    // ============================================

    if (
      refund.status !==
      RefundStatus.REQUESTED &&
      refund.status !==
      RefundStatus.PROCESSING
    ) {
      throw new AppError(
        "Refund is not eligible for finalization",

        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // VALIDATE PAYMENT STATUS
    // ============================================

    if (
      payment.status !==
      PaymentStatus.PAID
    ) {
      throw new AppError(
        "Only paid payments can be refunded",

        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // PREVENT MULTIPLE FULL REFUNDS
    // ============================================

    const anotherRefund =
      await RefundModel.exists({
        paymentId: payment._id,

        _id: {
          $ne: refund._id,
        },
      }).session(session);

    if (anotherRefund) {
      throw new AppError(
        "Another refund request exists for this payment",

        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // VALIDATE BOOKING STATUS
    // ============================================

    if (
      booking &&
      booking.status !==
      LiveSessionBookingStatus.REFUND_PENDING
    ) {
      throw new AppError(
        "Booking is not awaiting a refund",

        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // REVERSE TEACHER EARNING
    // ============================================

    if (earning) {
      await this._teacherEarningTransaction.reversePending(
        {
          paymentId,

          sourceType:
            RevenueSourceType.LIVE_CLASS,

          sourceId: liveSessionId,

          teacherId:
            earning.teacherId.toString(),

          learnerId: userId,

          grossAmount: payment.amount,

          currency: payment.currency,
        },

        session,
      );
    }

    // ============================================
    // CREDIT LEARNER WALLET
    // ============================================

    let walletTransactionId:
      string | undefined;

    if (isWalletRefund) {
      if (refund.walletTransactionId != null) {
        throw new AppError(
          "Unfinished refund already contains a wallet transaction reference",

          HttpStatusCode.CONFLICT,
        );
      }

      const walletMutation =
        await this._studentWalletMutationTransaction.execute(
          {
            userId,

            type:
              StudentWalletTransactionType.LIVE_SESSION_REFUND,

            amount: refund.amount,

            referenceId: refundId,

            description:
              "Live session refund credited to wallet",
          },

          session,
        );

      // Wallet credit and refund finalization
      // must always commit together.

      if (walletMutation.alreadyApplied) {
        throw new AppError(
          "Wallet refund requires financial reconciliation",

          HttpStatusCode.CONFLICT,
        );
      }

      walletTransactionId =
        walletMutation.transaction.transactionId;

      if (
        !walletTransactionId ||
        !/^[a-fA-F0-9]{24}$/.test(
          walletTransactionId,
        )
      ) {
        throw new Error(
          "Wallet refund transaction reference is missing or invalid",
        );
      }

      refund.walletTransactionId =
        new mongoose.Types.ObjectId(
          walletTransactionId,
        );
    } else {
      // Preserve the original Razorpay
      // refund reference.

      if (!input.gatewayRefund) {
        throw new Error(
          "Gateway refund reference is missing",
        );
      }

      refund.razorpayRefundId =
        input.gatewayRefund.id;
    }

    const now = new Date();

    // ============================================
    // MARK PAYMENT AS REFUNDED
    // ============================================

    payment.status =
      PaymentStatus.REFUNDED;

    await payment.save({ session });

    // ============================================
    // MARK BOOKING AS REFUNDED
    // ============================================

    if (booking) {
      booking.status =
        LiveSessionBookingStatus.REFUNDED;

      booking.refundedAt = now;

      await booking.save({ session });
    }

    // ============================================
    // MARK REFUND AS PROCESSED
    // ============================================

    refund.status =
      RefundStatus.PROCESSED;

    refund.processedAt = now;

    refund.failureReason = undefined;

    await refund.save({ session });

    // ============================================
    // RETURN FINALIZATION RESULT
    // ============================================

    return {
      refundId,

      paymentId,

      bookingId,

      bookingUpdated:
        Boolean(booking),

      alreadyProcessed: false,

      walletTransactionId,
    };
  }
}