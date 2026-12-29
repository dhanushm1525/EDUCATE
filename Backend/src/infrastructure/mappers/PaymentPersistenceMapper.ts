import {
  BasePayment,
  Payment,
  PaymentMethodDetails,
  PaymentStatus,
} from "../../domain/entities/Payment";

import { SubscriptionBillingPeriod } from "../../domain/entities/SubscriptionPlan";

import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";

import { PaymentMethod } from "../../shared/enums/PaymentMethod";

import { PaymentDocument } from "../database/models/PaymentModel";

export class PaymentPersistenceMapper {
  // ============================================
  // DATABASE DOCUMENT TO DOMAIN ENTITY
  // ============================================

  static toDomain(document: PaymentDocument): Payment {
    const paymentMethodDetails =
      this.resolvePaymentMethodDetails(document);

    const basePayment: BasePayment = {
      ...paymentMethodDetails,

      paymentId: document._id.toString(),

      userId: document.userId.toString(),

      sourceId: this.resolveSourceId(document),

      originalAmount:
        document.originalAmount ?? document.amount,

      discountAmount: document.discountAmount ?? 0,

      amount: document.amount,

      currency: document.currency,

      status: document.status,

      failureReason: document.failureReason,

      paidAt: document.paidAt,

      // ============================================
      // ABANDONED PAYMENT RECONCILIATION
      // ============================================

      abandonedAt: document.abandonedAt,

      nextAbandonedReconciliationAt:
        document.nextAbandonedReconciliationAt,

      createdAt: document.createdAt,

      updatedAt: document.updatedAt,
    };

    const sourceType = this.resolveSourceType(document);

    // ============================================
    // VALIDATE SUBSCRIPTION DETAILS
    // ============================================

    if (
      sourceType !== RevenueSourceType.SUBSCRIPTION &&
      document.subscriptionBillingPeriod !== undefined
    ) {
      throw new Error(
        "Unexpected subscription billing period",
      );
    }

    // ============================================
    // COURSE PAYMENT
    // ============================================

    if (sourceType === RevenueSourceType.COURSE) {
      if (
        !document.courseId ||
        document.courseId.toString() !== basePayment.sourceId ||
        document.liveSessionId !== undefined ||
        document.bookingId !== undefined ||
        document.reservationAttemptId !== undefined
      ) {
        throw new Error("Invalid course payment source");
      }

      return {
        ...basePayment,

        sourceType: RevenueSourceType.COURSE,

        courseId: document.courseId.toString(),

        couponId: document.couponId?.toString(),

        couponCode: document.couponCode,

        couponRedemptionId:
          document.couponRedemptionId?.toString(),
      };
    }

    // ============================================
    // LIVE SESSION PAYMENT
    // ============================================

    if (sourceType === RevenueSourceType.LIVE_CLASS) {
      if (
        !document.liveSessionId ||
        !document.bookingId ||
        !document.reservationAttemptId ||
        document.liveSessionId.toString() !==
        basePayment.sourceId ||
        document.courseId !== undefined ||
        document.couponId !== undefined ||
        document.couponCode !== undefined ||
        document.couponRedemptionId !== undefined ||
        basePayment.discountAmount !== 0 ||
        basePayment.originalAmount !== basePayment.amount
      ) {
        throw new Error(
          "Invalid live session payment source",
        );
      }

      return {
        ...basePayment,

        sourceType: RevenueSourceType.LIVE_CLASS,

        liveSessionId: document.liveSessionId.toString(),

        bookingId: document.bookingId.toString(),

        reservationAttemptId:
          document.reservationAttemptId,
      };
    }

    // ============================================
    // SUBSCRIPTION PAYMENT
    // ============================================

    if (sourceType === RevenueSourceType.SUBSCRIPTION) {
      const billingPeriod =
        document.subscriptionBillingPeriod;

      if (
        !document.sourceId ||
        (
          billingPeriod !== SubscriptionBillingPeriod.MONTHLY &&
          billingPeriod !== SubscriptionBillingPeriod.YEARLY
        ) ||
        document.courseId !== undefined ||
        document.liveSessionId !== undefined ||
        document.bookingId !== undefined ||
        document.reservationAttemptId !== undefined ||
        document.couponId !== undefined ||
        document.couponCode !== undefined ||
        document.couponRedemptionId !== undefined ||
        basePayment.discountAmount !== 0 ||
        basePayment.originalAmount !== basePayment.amount ||
        !Number.isSafeInteger(basePayment.amount) ||
        basePayment.amount <= 0 ||
        basePayment.currency !== "INR"
      ) {
        throw new Error(
          "Invalid subscription payment source",
        );
      }

      return {
        ...basePayment,

        sourceType: RevenueSourceType.SUBSCRIPTION,

        subscriptionBillingPeriod: billingPeriod,
      };
    }

    throw new Error("Unsupported payment source type");
  }

  // ============================================
  // RESOLVE PAYMENT METHOD DETAILS
  // ============================================

  private static resolvePaymentMethodDetails(
    document: PaymentDocument,
  ): PaymentMethodDetails {
    const paymentMethod =
      document.paymentMethod === undefined
        ? PaymentMethod.RAZORPAY
        : document.paymentMethod;

    // ============================================
    // RAZORPAY PAYMENT
    // ============================================

    if (paymentMethod === PaymentMethod.RAZORPAY) {
      if (
        typeof document.razorpayOrderId !== "string" ||
        !document.razorpayOrderId.trim()
      ) {
        throw new Error(
          "Razorpay payment order ID is missing",
        );
      }

      if (
        document.walletRequestId !== undefined ||
        document.studentWalletDebit !== undefined ||
        document.teacherWalletDebit !== undefined ||
        document.studentWalletTransactionId !== undefined ||
        document.teacherWalletTransactionId !== undefined
      ) {
        throw new Error(
          "Razorpay payment contains invalid wallet references",
        );
      }

      return {
        paymentMethod: PaymentMethod.RAZORPAY,

        razorpayOrderId: document.razorpayOrderId,

        razorpayPaymentId: document.razorpayPaymentId,
      };
    }

    // ============================================
    // VALIDATE SUPPORTED PAYMENT METHOD
    // ============================================

    if (paymentMethod !== PaymentMethod.WALLET) {
      throw new Error("Unsupported payment method");
    }

    // ============================================
    // VALIDATE WALLET REQUEST ID
    // ============================================

    const requestIdPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (
      typeof document.walletRequestId !== "string" ||
      !requestIdPattern.test(document.walletRequestId)
    ) {
      throw new Error(
        "Invalid wallet payment request ID",
      );
    }

    // ============================================
    // VALIDATE WALLET PAYMENT REFERENCES
    // ============================================

    if (
      document.razorpayOrderId !== undefined ||
      document.razorpayPaymentId !== undefined
    ) {
      throw new Error(
        "Wallet payment contains Razorpay references",
      );
    }

    // ============================================
    // VALIDATE WALLET PAYMENT STATUS
    // ============================================

    if (
      document.status !== PaymentStatus.PAID &&
      document.status !== PaymentStatus.REFUNDED
    ) {
      throw new Error("Invalid wallet payment status");
    }

    if (
      !(document.paidAt instanceof Date) ||
      !Number.isFinite(document.paidAt.getTime())
    ) {
      throw new Error(
        "Wallet payment has no valid paid timestamp",
      );
    }

    // ============================================
    // VALIDATE WALLET PAYMENT AMOUNT
    // ============================================

    if (
      document.currency !== "INR" ||
      !Number.isSafeInteger(document.amount) ||
      document.amount <= 0
    ) {
      throw new Error(
        "Invalid wallet payment amount or currency",
      );
    }

    // ============================================
    // VALIDATE WALLET DEBIT ALLOCATION
    // ============================================

    const studentWalletDebit =
      document.studentWalletDebit;

    const teacherWalletDebit =
      document.teacherWalletDebit;

    if (
      typeof studentWalletDebit !== "number" ||
      typeof teacherWalletDebit !== "number" ||
      !Number.isSafeInteger(studentWalletDebit) ||
      !Number.isSafeInteger(teacherWalletDebit) ||
      studentWalletDebit < 0 ||
      teacherWalletDebit < 0
    ) {
      throw new Error(
        "Invalid wallet payment debit allocation",
      );
    }

    const totalDebit =
      studentWalletDebit + teacherWalletDebit;

    if (
      !Number.isSafeInteger(totalDebit) ||
      totalDebit !== document.amount
    ) {
      throw new Error(
        "Wallet payment debit allocation is inconsistent",
      );
    }

    // ============================================
    // VALIDATE STUDENT WALLET LEDGER REFERENCE
    // ============================================

    if (
      (studentWalletDebit > 0 &&
        !document.studentWalletTransactionId) ||
      (studentWalletDebit === 0 &&
        document.studentWalletTransactionId !== undefined)
    ) {
      throw new Error(
        "Invalid student wallet transaction reference",
      );
    }

    // ============================================
    // VALIDATE TEACHER WALLET LEDGER REFERENCE
    // ============================================

    if (
      (teacherWalletDebit > 0 &&
        !document.teacherWalletTransactionId) ||
      (teacherWalletDebit === 0 &&
        document.teacherWalletTransactionId !== undefined)
    ) {
      throw new Error(
        "Invalid teacher wallet transaction reference",
      );
    }

    // ============================================
    // RETURN WALLET PAYMENT DETAILS
    // ============================================

    return {
      paymentMethod: PaymentMethod.WALLET,

      walletRequestId:
        document.walletRequestId.toLowerCase(),

      studentWalletDebit,

      teacherWalletDebit,

      studentWalletTransactionId:
        document.studentWalletTransactionId?.toString(),

      teacherWalletTransactionId:
        document.teacherWalletTransactionId?.toString(),
    };
  }

  // ============================================
  // RESOLVE PAYMENT SOURCE TYPE
  // ============================================

  private static resolveSourceType(
    document: PaymentDocument,
  ): RevenueSourceType {
    if (
      document.sourceType === RevenueSourceType.COURSE ||
      document.sourceType === RevenueSourceType.LIVE_CLASS ||
      document.sourceType === RevenueSourceType.SUBSCRIPTION
    ) {
      return document.sourceType;
    }

    // Support valid legacy course payment records.

    if (
      document.sourceType === undefined &&
      document.sourceId === undefined &&
      document.courseId &&
      document.liveSessionId === undefined &&
      document.bookingId === undefined &&
      document.reservationAttemptId === undefined &&
      document.subscriptionBillingPeriod === undefined
    ) {
      return RevenueSourceType.COURSE;
    }

    throw new Error(
      "Payment source type is missing or invalid",
    );
  }

  // ============================================
  // RESOLVE PAYMENT SOURCE ID
  // ============================================

  private static resolveSourceId(
    document: PaymentDocument,
  ): string {
    if (document.sourceId) {
      return document.sourceId.toString();
    }

    if (
      document.sourceType === undefined &&
      this.resolveSourceType(document) === RevenueSourceType.COURSE &&
      document.courseId
    ) {
      return document.courseId.toString();
    }

    throw new Error("Payment source ID is missing");
  }

  // ============================================
  // DOMAIN ENTITY TO DATABASE DOCUMENT
  // ============================================

  static toPersistence(payment: Payment) {
    const commonData = {
      userId: payment.userId,

      sourceType: payment.sourceType,

      sourceId: payment.sourceId,

      paymentMethod:
        payment.paymentMethod ?? PaymentMethod.RAZORPAY,

      originalAmount:
        payment.originalAmount ?? payment.amount,

      discountAmount: payment.discountAmount ?? 0,

      amount: payment.amount,

      currency: payment.currency,

      status: payment.status,

      failureReason: payment.failureReason,

      paidAt: payment.paidAt,

      // ============================================
      // ABANDONED PAYMENT RECONCILIATION
      // ============================================

      abandonedAt: payment.abandonedAt,

      nextAbandonedReconciliationAt:
        payment.nextAbandonedReconciliationAt,
    };

    // ============================================
    // MAP METHOD-SPECIFIC PAYMENT DETAILS
    // ============================================

    const methodData =
      payment.paymentMethod === PaymentMethod.WALLET
        ? {
          walletRequestId:
            payment.walletRequestId,

          studentWalletDebit:
            payment.studentWalletDebit,

          teacherWalletDebit:
            payment.teacherWalletDebit,

          studentWalletTransactionId:
            payment.studentWalletTransactionId,

          teacherWalletTransactionId:
            payment.teacherWalletTransactionId,
        }
        : {
          razorpayOrderId:
            payment.razorpayOrderId,

          razorpayPaymentId:
            payment.razorpayPaymentId,
        };

    // ============================================
    // MAP COURSE PAYMENT
    // ============================================

    if (payment.sourceType === RevenueSourceType.COURSE) {
      return {
        ...commonData,

        ...methodData,

        courseId: payment.courseId,

        couponId: payment.couponId,

        couponCode: payment.couponCode,

        couponRedemptionId:
          payment.couponRedemptionId,
      };
    }

    // ============================================
    // MAP LIVE SESSION PAYMENT
    // ============================================

    if (payment.sourceType === RevenueSourceType.LIVE_CLASS) {
      return {
        ...commonData,

        ...methodData,

        liveSessionId: payment.liveSessionId,

        bookingId: payment.bookingId,

        reservationAttemptId:
          payment.reservationAttemptId,
      };
    }

    // ============================================
    // MAP SUBSCRIPTION PAYMENT
    // ============================================

    if (payment.sourceType === RevenueSourceType.SUBSCRIPTION) {
      return {
        ...commonData,

        ...methodData,

        subscriptionBillingPeriod:
          payment.subscriptionBillingPeriod,
      };
    }

    throw new Error("Unsupported payment source type");
  }

  // ============================================
  // ALLOWED PAYMENT UPDATES
  // ============================================

  static toPersistenceUpdate(
    payment: Partial<Payment>,
  ) {
    const updateData: {
      razorpayPaymentId?: string;

      status?: Payment["status"];

      failureReason?: string;

      paidAt?: Date;
    } = {};

    if (payment.paymentMethod === PaymentMethod.WALLET) {
      if (payment.razorpayPaymentId !== undefined) {
        throw new Error(
          "Wallet payments cannot contain a Razorpay payment ID",
        );
      }
    } else if (
      payment.razorpayPaymentId !== undefined
    ) {
      updateData.razorpayPaymentId =
        payment.razorpayPaymentId;
    }

    if (payment.status !== undefined) {
      updateData.status = payment.status;
    }

    if (payment.failureReason !== undefined) {
      updateData.failureReason =
        payment.failureReason;
    }

    if (payment.paidAt !== undefined) {
      updateData.paidAt = payment.paidAt;
    }

    return updateData;
  }
}