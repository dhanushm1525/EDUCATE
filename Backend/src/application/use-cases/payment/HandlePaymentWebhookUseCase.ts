import {
  HandlePaymentWebhookInput,
  IHandlePaymentWebhookUseCase,
} from "../../interfaces/payment/IHandlePaymentWebhookUseCase";

import { IPaymentRepository } from "../../../domain/repositories/paymentRepositories/IPaymentRepository";

import { IPaymentWebhookVerifier } from "../../interfaces/services/IPaymentWebhookVerifier";

import { IPaidEnrollmentTransaction } from "../../interfaces/services/IPaidEnrollmentTransaction";

import { ISubscriptionPurchaseTransaction } from "../../interfaces/services/ISubscriptionPurchaseTransaction";

import { PaymentStatus } from "../../../domain/entities/Payment";

import { RevenueSourceType } from "../../../shared/enums/RevenueSourceType";

import { PaymentMethod } from "../../../shared/enums/PaymentMethod";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

// ============================================
// HANDLE PAYMENT WEBHOOK USE CASE
// ============================================

export class HandlePaymentWebhookUseCase
  implements IHandlePaymentWebhookUseCase {
  constructor(
    private readonly _paymentRepository: IPaymentRepository,

    private readonly _webhookVerifier: IPaymentWebhookVerifier,

    private readonly _paidEnrollmentTransaction: IPaidEnrollmentTransaction,

    private readonly _subscriptionPurchaseTransaction: ISubscriptionPurchaseTransaction,
  ) { }

  async execute(
    input: HandlePaymentWebhookInput,
  ): Promise<void> {
    // ============================================
    // VERIFY WEBHOOK SIGNATURE
    // ============================================

    const isSignatureValid =
      this._webhookVerifier.verifyWebhookSignature(
        input.rawBody,

        input.signature,
      );

    if (!isSignatureValid) {
      throw new AppError(
        "Invalid Razorpay webhook signature",

        HttpStatusCode.BAD_REQUEST,
      );
    }

    // ============================================
    // PARSE WEBHOOK PAYLOAD
    // ============================================

    let payload: {
      event?: string;

      payload?: {
        payment?: {
          entity?: {
            id?: string;

            order_id?: string;

            amount?: number;

            currency?: string;

            status?: string;
          };
        };
      };
    };

    try {
      payload = JSON.parse(input.rawBody);
    } catch {
      throw new AppError(
        "Invalid Razorpay webhook payload",

        HttpStatusCode.BAD_REQUEST,
      );
    }

    // ============================================
    // VALIDATE PAYLOAD STRUCTURE
    // ============================================

    if (
      !payload ||
      typeof payload !== "object" ||
      Array.isArray(payload)
    ) {
      throw new AppError(
        "Invalid Razorpay webhook payload",

        HttpStatusCode.BAD_REQUEST,
      );
    }

    // ============================================
    // IGNORE OTHER WEBHOOK EVENTS
    // ============================================

    if (payload.event !== "payment.captured") {
      return;
    }

    // ============================================
    // VALIDATE CAPTURED PAYMENT DETAILS
    // ============================================

    const razorpayPayment =
      payload.payload?.payment?.entity;

    if (
      !razorpayPayment ||
      typeof razorpayPayment.id !== "string" ||
      !razorpayPayment.id.trim() ||
      typeof razorpayPayment.order_id !== "string" ||
      !razorpayPayment.order_id.trim() ||
      typeof razorpayPayment.amount !== "number" ||
      !Number.isSafeInteger(razorpayPayment.amount) ||
      razorpayPayment.amount <= 0 ||
      razorpayPayment.currency !== "INR" ||
      razorpayPayment.status !== "captured"
    ) {
      throw new AppError(
        "Invalid captured payment details in webhook",

        HttpStatusCode.BAD_REQUEST,
      );
    }

    // ============================================
    // FIND LOCAL PAYMENT RECORD
    // ============================================

    const payment =
      await this._paymentRepository.findByRazorpayOrderId(
        razorpayPayment.order_id,
      );

    if (!payment || !payment.paymentId) {
      throw new Error(
        "Payment record not found for webhook order",
      );
    }

    // ============================================
    // VALIDATE PAYMENT SOURCE
    // ============================================

    if (
      payment.sourceType !== RevenueSourceType.COURSE &&
      payment.sourceType !== RevenueSourceType.SUBSCRIPTION
    ) {
      throw new AppError(
        "Payment source completion is not implemented",

        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // VALIDATE PAYMENT METHOD
    // ============================================

    if (payment.paymentMethod === PaymentMethod.WALLET) {
      throw new AppError(
        "Wallet payments cannot be completed through Razorpay webhooks",

        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // VALIDATE RAZORPAY ORDER ID
    // ============================================

    if (
      !payment.razorpayOrderId ||
      payment.razorpayOrderId !== razorpayPayment.order_id
    ) {
      throw new AppError(
        "Webhook payment order does not match the local payment",

        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // VALIDATE EXISTING PAYMENT REFERENCE
    // ============================================

    if (
      payment.razorpayPaymentId &&
      payment.razorpayPaymentId !== razorpayPayment.id
    ) {
      throw new AppError(
        "Payment is linked to another Razorpay payment",

        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // VALIDATE AMOUNT AND CURRENCY
    // ============================================

    if (
      payment.amount !== razorpayPayment.amount ||
      payment.currency !== razorpayPayment.currency
    ) {
      throw new AppError(
        "Webhook payment amount or currency mismatch",

        HttpStatusCode.BAD_REQUEST,
      );
    }

    // ============================================
    // COMPLETE SUBSCRIPTION PURCHASE
    // ============================================

    if (
      payment.sourceType === RevenueSourceType.SUBSCRIPTION
    ) {
      // ============================================
      // IGNORE REPEATED CAPTURE AFTER REFUND
      // ============================================

      if (
        payment.status === PaymentStatus.REFUNDED &&
        payment.razorpayPaymentId === razorpayPayment.id
      ) {
        return;
      }

      // ============================================
      // COMPLETE SUBSCRIPTION PAYMENT
      // ============================================

      try {
        await this._subscriptionPurchaseTransaction.confirmRazorpay({
          paymentRecordId: payment.paymentId,

          userId: payment.userId,

          capturedPayment: {
            id: razorpayPayment.id,

            order_id: razorpayPayment.order_id,

            amount: razorpayPayment.amount,

            currency: razorpayPayment.currency,

            status: razorpayPayment.status,
          },
        });
      } catch (error: unknown) {
        // ============================================
        // HANDLE LATE SUBSCRIPTION CAPTURE
        // ============================================

        const recorded =
          await this._paymentRepository.recordAbandonedCapture(
            payment.paymentId,

            razorpayPayment.id,
          );

        if (recorded) {
          return;
        }

        // ============================================
        // CHECK CONCURRENT REFUND COMPLETION
        // ============================================

        const latestPayment =
          await this._paymentRepository.findById(
            payment.paymentId,
          );

        if (
          latestPayment?.sourceType ===
          RevenueSourceType.SUBSCRIPTION &&
          latestPayment.status === PaymentStatus.REFUNDED &&
          latestPayment.razorpayPaymentId ===
          razorpayPayment.id
        ) {
          return;
        }

        throw error;
      }

      return;
    }

    // ============================================
    // HANDLE REFUNDED ABANDONED COURSE PAYMENT
    // ============================================

    if (
      payment.status === PaymentStatus.REFUNDED &&
      payment.abandonedAt &&
      payment.razorpayPaymentId === razorpayPayment.id
    ) {
      return;
    }

    // ============================================
    // HANDLE ABANDONED COURSE PAYMENT
    // ============================================

    if (payment.status === PaymentStatus.ABANDONED) {
      const recorded =
        await this._paymentRepository.recordAbandonedCapture(
          payment.paymentId,

          razorpayPayment.id,
        );

      if (recorded) {
        return;
      }

      throw new AppError(
        "Abandoned payment state changed",

        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // VALIDATE COURSE PAYMENT STATUS
    // ============================================

    if (
      payment.status !== PaymentStatus.CREATED &&
      payment.status !== PaymentStatus.PROCESSING &&
      payment.status !== PaymentStatus.PAID
    ) {
      throw new AppError(
        "Payment is not eligible for webhook completion",

        HttpStatusCode.BAD_REQUEST,
      );
    }

    // ============================================
    // COMPLETE PAID COURSE ENROLLMENT
    // ============================================

    try {
      await this._paidEnrollmentTransaction.execute({
        paymentRecordId: payment.paymentId,

        razorpayPaymentId: razorpayPayment.id,

        userId: payment.userId,

        courseId: payment.courseId,
      });
    } catch (error: unknown) {
      // Checkout may have been abandoned while
      // enrollment completion was being attempted.

      const recorded =
        await this._paymentRepository.recordAbandonedCapture(
          payment.paymentId,

          razorpayPayment.id,
        );

      if (recorded) {
        return;
      }

      throw error;
    }
  }
}