import {
  IVerifyPaymentUseCase,
  VerifyPaymentInput,
} from "../../interfaces/payment/IVerifyPaymentUseCase";

import { IPaymentRepository } from "../../../domain/repositories/paymentRepositories/IPaymentRepository";

import { IPaymentVerificationGateway } from "../../interfaces/services/IPaymentVerificationGateway";

import { IPaidEnrollmentTransaction } from "../../interfaces/services/IPaidEnrollmentTransaction";

import { PaymentStatus } from "../../../domain/entities/Payment";

import { RevenueSourceType } from "../../../shared/enums/RevenueSourceType";

import { PaymentMethod } from "../../../shared/enums/PaymentMethod";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class VerifyPaymentUseCase
  implements IVerifyPaymentUseCase {
  constructor(
    private readonly _paymentRepository:
      IPaymentRepository,

    private readonly _paymentGateway:
      IPaymentVerificationGateway,

    private readonly _paidEnrollmentTransaction:
      IPaidEnrollmentTransaction,
  ) { }

  async execute(
    userId: string,

    input: VerifyPaymentInput,
  ) {
    // ============================================
    // FIND PAYMENT
    // ============================================

    const payment =
      await this._paymentRepository.findByRazorpayOrderId(
        input.razorpayOrderId,
      );

    if (!payment) {
      throw new AppError(
        "Payment record not found",
        HttpStatusCode.NOT_FOUND,
      );
    }

    if (!payment.paymentId) {
      throw new Error(
        "Payment record ID is missing",
      );
    }

    // ============================================
    // VALIDATE OWNERSHIP
    // ============================================

    if (payment.userId !== userId) {
      throw new AppError(
        "You are not authorized to verify this payment",
        HttpStatusCode.FORBIDDEN,
      );
    }

    // ============================================
    // VALIDATE PAYMENT SOURCE
    // ============================================

    if (
      payment.sourceType !==
      RevenueSourceType.COURSE
    ) {
      throw new AppError(
        "Payment source is not supported by course verification",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // VALIDATE PAYMENT METHOD
    // ============================================

    if (
      payment.paymentMethod ===
      PaymentMethod.WALLET
    ) {
      throw new AppError(
        "Wallet payments do not require Razorpay verification",
        HttpStatusCode.CONFLICT,
      );
    }

    if (!payment.razorpayOrderId) {
      throw new AppError(
        "Razorpay order ID is missing",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // VERIFY PAYMENT SIGNATURE
    // ============================================

    const isSignatureValid =
      this._paymentGateway.verifyPaymentSignature(
        payment.razorpayOrderId,

        input.razorpayPaymentId,

        input.razorpaySignature,
      );

    if (!isSignatureValid) {
      throw new AppError(
        "Invalid payment signature",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    // ============================================
    // VALIDATE EXISTING GATEWAY PAYMENT REFERENCE
    // ============================================

    if (
      payment.razorpayPaymentId &&
      payment.razorpayPaymentId !==
      input.razorpayPaymentId
    ) {
      throw new AppError(
        "Payment is linked to another Razorpay payment",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // HANDLE ALREADY COMPLETED PAYMENT
    // ============================================

    if (payment.status === PaymentStatus.PAID) {
      if (
        payment.razorpayPaymentId !==
        input.razorpayPaymentId
      ) {
        throw new AppError(
          "Payment was completed with another payment ID",
          HttpStatusCode.CONFLICT,
        );
      }

      return this._paidEnrollmentTransaction.execute({
        paymentRecordId:
          payment.paymentId,

        razorpayPaymentId:
          input.razorpayPaymentId,

        userId,

        courseId:
          payment.courseId,
      });
    }

    // ============================================
    // VALIDATE PAYMENT STATUS
    // ============================================

    if (
      payment.status !== PaymentStatus.CREATED &&
      payment.status !== PaymentStatus.PROCESSING &&
      payment.status !== PaymentStatus.ABANDONED
    ) {
      throw new AppError(
        "Payment is not eligible for verification",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    // ============================================
    // FETCH PAYMENT FROM RAZORPAY
    // ============================================

    const razorpayPayment =
      await this._paymentGateway.fetchPayment(
        input.razorpayPaymentId,
      );

    // ============================================
    // VALIDATE PAYMENT AND ORDER ID
    // ============================================

    if (
      razorpayPayment.id !==
      input.razorpayPaymentId ||
      razorpayPayment.order_id !==
      payment.razorpayOrderId
    ) {
      throw new AppError(
        "Payment details do not match the order",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    // ============================================
    // VALIDATE AMOUNT AND CURRENCY
    // ============================================

    if (
      razorpayPayment.amount !== payment.amount ||
      razorpayPayment.currency !== payment.currency
    ) {
      throw new AppError(
        "Payment amount or currency mismatch",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    // ============================================
    // VALIDATE CAPTURED STATUS
    // ============================================

    if (razorpayPayment.status !== "captured") {
      throw new AppError(
        "Payment has not been captured",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    // ============================================
    // HANDLE LATE CAPTURE
    // ============================================

    if (
      payment.status ===
      PaymentStatus.ABANDONED
    ) {
      const recorded =
        await this._paymentRepository.recordAbandonedCapture(
          payment.paymentId,

          input.razorpayPaymentId,
        );

      if (!recorded) {
        throw new AppError(
          "Abandoned payment state changed. Please refresh.",
          HttpStatusCode.CONFLICT,
        );
      }

      throw new AppError(
        "Payment was received after checkout cancellation and requires refund reconciliation",
        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // COMPLETE PAID COURSE ENROLLMENT
    // ============================================

    try {
      return await this._paidEnrollmentTransaction.execute({
        paymentRecordId:
          payment.paymentId,

        razorpayPaymentId:
          input.razorpayPaymentId,

        userId,

        courseId:
          payment.courseId,
      });
    } catch (error: unknown) {
      // Checkout may have been abandoned
      // concurrently with payment verification.

      const recorded =
        await this._paymentRepository.recordAbandonedCapture(
          payment.paymentId,

          input.razorpayPaymentId,
        );

      if (recorded) {
        throw new AppError(
          "Payment was received after checkout cancellation and requires refund reconciliation",
          HttpStatusCode.CONFLICT,
        );
      }

      throw error;
    }
  }
}