import mongoose, { ClientSession } from "mongoose";

import {
  ILiveSessionRefundProcessingTransaction,
  PrepareLiveSessionRefundResult,
} from "../../application/interfaces/services/ILiveSessionRefundProcessingTransaction";

import { GatewayRefund } from "../../application/interfaces/services/IPaymentRefundGateway";

import { PaymentStatus } from "../../domain/entities/Payment";

import { RefundStatus } from "../../shared/enums/RefundStatus";
import { RefundDestination } from "../../shared/enums/RefundDestination";
import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";
import { LiveSessionBookingStatus } from "../../shared/enums/LiveSessionBookingStatus";
import { EarningStatus } from "../../shared/enums/EarningStatus";

import { RefundModel } from "../database/models/RefundModel";
import { PaymentModel } from "../database/models/PaymentModel";
import { LiveSessionBookingModel } from "../database/models/LiveSessionBookingModel";
import { TeacherEarningModel } from "../database/models/TeacherEarningModel";

import { AppError } from "../../shared/errors/AppError";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

// ============================================
// LIVE SESSION REFUND PROCESSING TRANSACTION
// ============================================

export class MongoLiveSessionRefundProcessingTransaction
  implements ILiveSessionRefundProcessingTransaction {
  // ============================================
  // PREPARE REFUND
  // ============================================

  async prepare(
    refundId: string,
  ): Promise<PrepareLiveSessionRefundResult> {
    if (
      !/^[a-fA-F0-9]{24}$/.test(
        refundId,
      )
    ) {
      throw new AppError(
        "Invalid refund identity",

        HttpStatusCode.BAD_REQUEST,
      );
    }

    return this.withTransaction<PrepareLiveSessionRefundResult>(
      async (session) => {
        // ============================================
        // FIND REFUND REQUEST
        // ============================================

        const refund =
          await RefundModel.findById(
            refundId,
          ).session(session);

        if (!refund) {
          throw new AppError(
            "Refund request not found",

            HttpStatusCode.NOT_FOUND,
          );
        }

        // ============================================
        // RESOLVE REFUND DESTINATION
        // ============================================

        const destination =
          refund.destination ??
          RefundDestination.RAZORPAY;

        if (
          destination !==
          RefundDestination.RAZORPAY &&
          destination !==
          RefundDestination.STUDENT_WALLET
        ) {
          throw new AppError(
            "Invalid refund destination",

            HttpStatusCode.CONFLICT,
          );
        }

        // ============================================
        // PREVENT CROSS-DESTINATION REFUNDS
        // ============================================

        if (
          destination ===
          RefundDestination.STUDENT_WALLET &&
          refund.razorpayRefundId != null
        ) {
          throw new AppError(
            "Wallet refund contains a gateway refund reference",

            HttpStatusCode.CONFLICT,
          );
        }

        if (
          destination ===
          RefundDestination.RAZORPAY &&
          refund.walletTransactionId != null
        ) {
          throw new AppError(
            "Gateway refund contains a wallet transaction reference",

            HttpStatusCode.CONFLICT,
          );
        }

        // ============================================
        // HANDLE TERMINAL REFUND STATES
        // ============================================

        if (
          refund.status ===
          RefundStatus.PROCESSED ||
          refund.status ===
          RefundStatus.FAILED
        ) {
          return {
            status: refund.status,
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
            "Refund cannot be processed",

            HttpStatusCode.CONFLICT,
          );
        }

        if (
          destination ===
          RefundDestination.STUDENT_WALLET &&
          refund.walletTransactionId != null
        ) {
          throw new AppError(
            "Unfinished wallet refund requires reconciliation",

            HttpStatusCode.CONFLICT,
          );
        }

        // ============================================
        // VALIDATE ASSOCIATED PAYMENT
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
          !payment.razorpayPaymentId ||
          !payment.bookingId ||
          !payment.liveSessionId ||
          !payment.reservationAttemptId ||
          !payment.paidAt ||
          payment.status !==
          PaymentStatus.PAID
        ) {
          throw new AppError(
            "Payment is not eligible for refund",

            HttpStatusCode.CONFLICT,
          );
        }

        const paymentId =
          payment._id.toString();

        const liveSessionId =
          payment.liveSessionId.toString();

        // ============================================
        // VALIDATE REFUND AMOUNT AND CURRENCY
        // ============================================

        if (
          !Number.isSafeInteger(
            refund.amount,
          ) ||
          refund.amount <= 0 ||
          refund.amount !==
          payment.amount ||
          refund.currency !== "INR" ||
          payment.currency !==
          refund.currency ||
          payment.sourceId?.toString() !==
          liveSessionId
        ) {
          throw new AppError(
            "Invalid refund amount or currency",

            HttpStatusCode.CONFLICT,
          );
        }

        // ============================================
        // PREVENT MULTIPLE FULL REFUND REQUESTS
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
        // IDENTIFY UNFULFILLED PAYMENT REFUND
        // ============================================

        const isUnfulfilledPaymentRefund =
          refund.requestId ===
          `live-session-unfulfilled:${paymentId}`;

        // ============================================
        // FIND ASSOCIATED BOOKING
        // ============================================

        const booking =
          await LiveSessionBookingModel.findOne({
            _id: payment.bookingId,

            reservationAttemptId:
              payment.reservationAttemptId,
          }).session(session);

        if (
          !booking &&
          !isUnfulfilledPaymentRefund
        ) {
          throw new AppError(
            "Associated booking not found",

            HttpStatusCode.CONFLICT,
          );
        }

        // ============================================
        // VALIDATE BOOKING STATE
        // ============================================

        if (booking) {
          if (
            booking.status !==
            LiveSessionBookingStatus.REFUND_PENDING ||
            booking.paymentId?.toString() !==
            paymentId ||
            booking.liveSessionId.toString() !==
            liveSessionId ||
            booking.userId.toString() !==
            payment.userId.toString() ||
            booking.amount !==
            refund.amount ||
            booking.currency !==
            refund.currency ||
            (
              isUnfulfilledPaymentRefund
                ? Boolean(
                  booking.bookedAt,
                )
                : !booking.bookedAt
            )
          ) {
            throw new AppError(
              "Booking is not eligible for refund",

              HttpStatusCode.CONFLICT,
            );
          }
        }

        // ============================================
        // VALIDATE TEACHER EARNING STATE
        // ============================================

        const earning =
          await TeacherEarningModel.findOne({
            paymentId: payment._id,
          }).session(session);

        if (
          isUnfulfilledPaymentRefund
        ) {
          if (earning) {
            throw new AppError(
              "Unexpected earning for unfulfilled payment",

              HttpStatusCode.CONFLICT,
            );
          }
        } else {
          // Confirmed booking refunds require
          // the associated earning to be
          // safely reversed before processing.

          if (
            !earning ||
            earning.status !==
            EarningStatus.REVERSED ||
            earning.sourceType !==
            RevenueSourceType.LIVE_CLASS ||
            earning.sourceId.toString() !==
            liveSessionId ||
            earning.learnerId.toString() !==
            payment.userId.toString() ||
            earning.grossAmount !==
            payment.amount ||
            earning.currency !==
            payment.currency
          ) {
            throw new AppError(
              "Teacher earning has not been safely reversed",

              HttpStatusCode.CONFLICT,
            );
          }
        }

        // ============================================
        // MARK REFUND AS PROCESSING
        // ============================================

        if (
          refund.status ===
          RefundStatus.REQUESTED
        ) {
          refund.status =
            RefundStatus.PROCESSING;

          refund.failureReason =
            undefined;

          await refund.save({
            session,
          });
        }

        // ============================================
        // PREPARE WALLET REFUND
        // ============================================

        if (
          destination ===
          RefundDestination.STUDENT_WALLET
        ) {
          return {
            status:
              RefundStatus.PROCESSING,

            destination:
              RefundDestination.STUDENT_WALLET,

            refundId:
              refund._id.toString(),

            amount:
              refund.amount,
          };
        }

        // ============================================
        // PREPARE RAZORPAY REFUND
        // ============================================

        return {
          status:
            RefundStatus.PROCESSING,

          destination:
            RefundDestination.RAZORPAY,

          refundId:
            refund._id.toString(),

          razorpayPaymentId:
            payment.razorpayPaymentId,

          razorpayRefundId:
            refund.razorpayRefundId,

          amount:
            refund.amount,
        };
      },
    );
  }

  // ============================================
  // RECORD GATEWAY REFUND RESULT
  // ============================================

  async recordGatewayResult(
    refundId: string,

    gatewayRefund: GatewayRefund,
  ): Promise<RefundStatus> {
    if (
      !/^[a-fA-F0-9]{24}$/.test(
        refundId,
      )
    ) {
      throw new AppError(
        "Invalid refund identity",

        HttpStatusCode.BAD_REQUEST,
      );
    }

    return this.withTransaction(
      async (session) => {
        // ============================================
        // FIND REFUND REQUEST
        // ============================================

        const refund =
          await RefundModel.findById(
            refundId,
          ).session(session);

        if (!refund) {
          throw new AppError(
            "Refund request not found",

            HttpStatusCode.NOT_FOUND,
          );
        }

        // ============================================
        // REQUIRE RAZORPAY REFUND DESTINATION
        // ============================================

        const destination =
          refund.destination ??
          RefundDestination.RAZORPAY;

        if (
          destination !==
          RefundDestination.RAZORPAY ||
          refund.walletTransactionId != null
        ) {
          throw new AppError(
            "Gateway results cannot be recorded for wallet refunds",

            HttpStatusCode.CONFLICT,
          );
        }

        // ============================================
        // FIND ASSOCIATED PAYMENT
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
          !payment.razorpayPaymentId
        ) {
          throw new AppError(
            "Associated payment not found",

            HttpStatusCode.CONFLICT,
          );
        }

        // ============================================
        // VALIDATE GATEWAY RESPONSE
        // ============================================

        const expectedReceipt =
          `ls_refund_${refund._id.toString().toLowerCase()}`;

        if (
          !/^rfnd_[a-zA-Z0-9]+$/.test(
            gatewayRefund.id,
          ) ||
          gatewayRefund.paymentId !==
          payment.razorpayPaymentId ||
          gatewayRefund.amount !==
          refund.amount ||
          gatewayRefund.amount !==
          payment.amount ||
          gatewayRefund.currency !==
          refund.currency ||
          gatewayRefund.currency !==
          payment.currency ||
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

        // ============================================
        // PROTECT TERMINAL REFUND STATES
        // ============================================

        if (
          refund.status ===
          RefundStatus.PROCESSED ||
          refund.status ===
          RefundStatus.FAILED
        ) {
          if (
            refund.razorpayRefundId !==
            gatewayRefund.id ||
            (
              refund.status ===
              RefundStatus.PROCESSED &&
              gatewayRefund.status ===
              "failed"
            ) ||
            (
              refund.status ===
              RefundStatus.FAILED &&
              gatewayRefund.status ===
              "processed"
            )
          ) {
            throw new AppError(
              "Conflicting refund outcome",

              HttpStatusCode.CONFLICT,
            );
          }

          return refund.status;
        }

        // ============================================
        // VALIDATE REFUND PROCESSING STATE
        // ============================================

        if (
          refund.status !==
          RefundStatus.PROCESSING ||
          payment.status !==
          PaymentStatus.PAID
        ) {
          throw new AppError(
            "Refund is not awaiting a gateway result",

            HttpStatusCode.CONFLICT,
          );
        }

        // ============================================
        // SAVE GATEWAY REFUND REFERENCE
        // ============================================

        refund.razorpayRefundId =
          gatewayRefund.id;

        // ============================================
        // HANDLE DEFINITIVE GATEWAY FAILURE
        // ============================================

        if (
          gatewayRefund.status ===
          "failed"
        ) {
          refund.status =
            RefundStatus.FAILED;

          refund.failureReason =
            "Refund failed at the payment gateway";
        }

        // Pending or processed gateway refunds
        // remain PROCESSING until their atomic
        // finalization succeeds.

        await refund.save({
          session,
        });

        return refund.status;
      },
    );
  }

  // ============================================
  // TRANSACTION HELPER
  // ============================================

  private async withTransaction<T>(
    operation: (
      session: ClientSession,
    ) => Promise<T>,
  ): Promise<T> {
    const session =
      await mongoose.startSession();

    try {
      return await session.withTransaction(
        async () =>
          operation(session),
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
}