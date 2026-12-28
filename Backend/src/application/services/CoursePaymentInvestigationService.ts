import {
  IPaymentReconciliationGateway,
  RazorpayReconciliationOrder,
  RazorpayReconciliationPayment,
} from "../interfaces/services/IPaymentReconciliationGateway";

import { RazorpayCoursePayment } from "../../domain/entities/Payment";

// ============================================
// COURSE PAYMENT INVESTIGATION OUTCOME
// ============================================

export type CoursePaymentInvestigationOutcome =
  | {
      status: "unpaid";
    }
  | {
      status: "captured";

      razorpayPaymentId: string;
    }
  | {
      status: "unresolved";

      reason: string;
    };

// ============================================
// COURSE PAYMENT INVESTIGATION SERVICE
// ============================================

export class CoursePaymentInvestigationService {
  constructor(
    private readonly _paymentGateway: IPaymentReconciliationGateway,
  ) {}

  // ============================================
  // INVESTIGATE EXISTING RAZORPAY PAYMENT
  // ============================================

  async investigate(
    payment: RazorpayCoursePayment,
  ): Promise<CoursePaymentInvestigationOutcome> {
    // ==========================================
    // VALIDATE LOCAL PAYMENT DETAILS
    // ==========================================

    if (
      typeof payment.razorpayOrderId !== "string" ||
      !/^order_[a-zA-Z0-9]+$/.test(
        payment.razorpayOrderId,
      ) ||
      !Number.isSafeInteger(payment.amount) ||
      payment.amount <= 0 ||
      payment.currency !== "INR"
    ) {
      return {
        status: "unresolved",

        reason: "Invalid local payment details",
      };
    }

    // ==========================================
    // FETCH INITIAL ORDER SNAPSHOT
    // ==========================================

    const initialOrder =
      await this._paymentGateway.fetchOrder(
        payment.razorpayOrderId,
      );

    if (
      !this.matchesLocalPayment(
        initialOrder,
        payment,
      )
    ) {
      return {
        status: "unresolved",

        reason: "Razorpay order details mismatch",
      };
    }

    // ==========================================
    // FETCH PAYMENT ATTEMPTS
    // ==========================================

    const attempts =
      await this._paymentGateway.fetchOrderPayments(
        payment.razorpayOrderId,
      );

    // ==========================================
    // RECHECK ORDER STATUS
    // ==========================================

    const latestOrder =
      await this._paymentGateway.fetchOrder(
        payment.razorpayOrderId,
      );

    if (
      !this.hasSameOrderSnapshot(
        initialOrder,
        latestOrder,
      )
    ) {
      return {
        status: "unresolved",

        reason:
          "Razorpay order changed during investigation",
      };
    }

    // ==========================================
    // VALIDATE PAYMENT ATTEMPTS
    // ==========================================

    const paymentIds = new Set<string>();

    for (const attempt of attempts) {
      if (
        !this.matchesPaymentAttempt(
          attempt,
          payment,
        ) ||
        paymentIds.has(attempt.id)
      ) {
        return {
          status: "unresolved",

          reason:
            "Invalid or inconsistent payment attempts",
        };
      }

      paymentIds.add(attempt.id);
    }

    // ==========================================
    // CHECK CAPTURED PAYMENTS
    // ==========================================

    const capturedPayments = attempts.filter(
      (attempt) =>
        attempt.status === "captured" &&
        attempt.captured === true,
    );

    if (
      latestOrder.status === "paid" &&
      latestOrder.amountPaid === payment.amount &&
      latestOrder.amountDue === 0 &&
      capturedPayments.length === 1
    ) {
      const capturedPayment =
        capturedPayments[0];

      const otherAttemptsAreFailed =
        attempts.every(
          (attempt) =>
            attempt.id === capturedPayment.id ||
            this.isFailedAttempt(attempt),
        );

      if (
        capturedPayment.amountRefunded === 0 &&
        capturedPayment.refundStatus === null &&
        otherAttemptsAreFailed &&
        (
          !payment.razorpayPaymentId ||
          payment.razorpayPaymentId ===
            capturedPayment.id
        )
      ) {
        return {
          status: "captured",

          razorpayPaymentId:
            capturedPayment.id,
        };
      }

      return {
        status: "unresolved",

        reason:
          "Captured payment requires reconciliation",
      };
    }

    // ==========================================
    // CHECK UNPAID ORDERS
    // ==========================================

    const hasNoPaidAmount =
      latestOrder.amountPaid === 0 &&
      latestOrder.amountDue === payment.amount;

    if (
      hasNoPaidAmount &&
      !payment.razorpayPaymentId
    ) {
      // No payment has been attempted.

      if (
        latestOrder.status === "created" &&
        attempts.length === 0
      ) {
        return {
          status: "unpaid",
        };
      }

      // Every existing payment attempt failed.

      if (
        latestOrder.status === "attempted" &&
        attempts.length > 0 &&
        attempts.every((attempt) =>
          this.isFailedAttempt(attempt),
        )
      ) {
        return {
          status: "unpaid",
        };
      }
    }

    // ==========================================
    // AUTHORIZED OR AMBIGUOUS PAYMENT
    // ==========================================

    return {
      status: "unresolved",

      reason:
        "An existing Razorpay payment requires reconciliation",
    };
  }

  // ============================================
  // VALIDATE ORDER AGAINST LOCAL PAYMENT
  // ============================================

  private matchesLocalPayment(
    order: RazorpayReconciliationOrder,

    payment: RazorpayCoursePayment,
  ): boolean {
    return (
      order.id === payment.razorpayOrderId &&
      order.amount === payment.amount &&
      order.currency === payment.currency
    );
  }

  // ============================================
  // VALIDATE INDIVIDUAL PAYMENT ATTEMPT
  // ============================================

  private matchesPaymentAttempt(
    attempt: RazorpayReconciliationPayment,

    payment: RazorpayCoursePayment,
  ): boolean {
    return (
      typeof attempt.id === "string" &&
      /^pay_[a-zA-Z0-9]+$/.test(attempt.id) &&
      attempt.order_id ===
        payment.razorpayOrderId &&
      attempt.amount === payment.amount &&
      attempt.currency === payment.currency
    );
  }

  // ============================================
  // CHECK FAILED PAYMENT ATTEMPT
  // ============================================

  private isFailedAttempt(
    attempt: RazorpayReconciliationPayment,
  ): boolean {
    return (
      attempt.status === "failed" &&
      attempt.captured === false &&
      (
        attempt.amountRefunded === 0 ||
        attempt.amountRefunded === null
      ) &&
      attempt.refundStatus === null
    );
  }

  // ============================================
  // COMPARE ORDER SNAPSHOTS
  // ============================================

  private hasSameOrderSnapshot(
    initial: RazorpayReconciliationOrder,

    latest: RazorpayReconciliationOrder,
  ): boolean {
    return (
      initial.id === latest.id &&
      initial.amount === latest.amount &&
      initial.currency === latest.currency &&
      initial.receipt === latest.receipt &&
      initial.status === latest.status &&
      initial.amountPaid === latest.amountPaid &&
      initial.amountDue === latest.amountDue
    );
  }
}