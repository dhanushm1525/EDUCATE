import { IStudentWalletRechargeRepository } from "../../domain/repositories/studentWalletRepositories/IStudentWalletRechargeRepository";

import { IPaymentReconciliationGateway } from "../interfaces/services/IPaymentReconciliationGateway";

import {
  IStudentWalletRechargeCreditTransaction,
  StudentWalletRechargeCreditPayment,
} from "../interfaces/services/IStudentWalletRechargeCreditTransaction";

import { StudentWalletRechargePolicy } from "../../domain/policies/StudentWalletRechargePolicy";

import { StudentWalletRechargeStatus } from "../../shared/enums/StudentWalletRechargeStatus";

// ============================================
// RECOVERY RESULT
// ============================================

export type StudentWalletRechargeRecoveryResult =
  | "credited"
  | "already_credited"
  | "awaiting_payment"
  | "order_unresolved"
  | "not_eligible";

export class StudentWalletRechargeRecoveryService {
  constructor(
    private readonly _rechargeRepository: IStudentWalletRechargeRepository,

    private readonly _paymentReconciliationGateway: IPaymentReconciliationGateway,

    private readonly _rechargeCreditTransaction: IStudentWalletRechargeCreditTransaction,
  ) {}

  // ============================================
  // RECOVER STUDENT WALLET RECHARGE
  // ============================================

  async recover(
    rechargeId: string,
  ): Promise<StudentWalletRechargeRecoveryResult> {
    // ============================================
    // FIND LATEST RECHARGE STATE
    // ============================================

    let recharge =
      await this._rechargeRepository.findById(
        rechargeId,
      );

    if (!recharge) {
      return "not_eligible";
    }

    if (
      recharge.status ===
      StudentWalletRechargeStatus.CREDITED
    ) {
      return "already_credited";
    }

    if (
      recharge.status ===
      StudentWalletRechargeStatus.FAILED
    ) {
      return "not_eligible";
    }

    // No external order creation was attempted.

    if (!recharge.gatewayRequestStartedAt) {
      return "not_eligible";
    }

    if (
      !recharge.rechargeId ||
      recharge.receipt !==
        `sw_${recharge.rechargeId}`
    ) {
      throw new Error(
        "Invalid recharge recovery reference",
      );
    }

    // ============================================
    // RECOVER MISSING RAZORPAY ORDER ID
    // ============================================

    if (!recharge.razorpayOrderId) {
      const searchResult =
        await this._paymentReconciliationGateway.findOrdersByReceipt(
          recharge.receipt,
        );

      // ============================================
      // PREVENT UNSAFE ORDER RECOVERY
      // ============================================

      if (
        searchResult.potentiallyTruncated ||
        searchResult.orders.length > 1
      ) {
        throw new Error(
          "Multiple or incomplete recharge order results require manual review",
        );
      }

      if (searchResult.orders.length === 0) {
        await this._rechargeRepository.markReconciliationRequired(
          rechargeId,

          "Gateway order could not be located",
        );

        // Never create another order automatically.

        return "order_unresolved";
      }

      const recoveredOrder =
        searchResult.orders[0];

      // ============================================
      // VALIDATE RECOVERED ORDER
      // ============================================

      StudentWalletRechargePolicy.validateOrder(
        recharge,

        recoveredOrder,
      );

      // ============================================
      // SAVE RECOVERED ORDER
      // ============================================

      const updatedRecharge =
        await this._rechargeRepository.markOrderCreated(
          rechargeId,

          recoveredOrder.id,

          new Date(),
        );

      // ============================================
      // HANDLE CONCURRENT RECOVERY OR VERIFICATION
      // ============================================

      recharge =
        updatedRecharge ??
        (await this._rechargeRepository.findById(
          rechargeId,
        ));

      if (!recharge) {
        throw new Error(
          "Recharge disappeared during recovery",
        );
      }

      if (
        recharge.razorpayOrderId !==
        recoveredOrder.id
      ) {
        throw new Error(
          "Recovered order does not match persisted recharge",
        );
      }

      if (
        recharge.status ===
        StudentWalletRechargeStatus.CREDITED
      ) {
        return "already_credited";
      }
    }

    // ============================================
    // VALIDATE RECHARGE PAYMENT STATE
    // ============================================

    StudentWalletRechargePolicy.validatePaymentState(
      recharge,
    );

    if (!recharge.razorpayOrderId) {
      throw new Error(
        "Recharge recovery requires a Razorpay order ID",
      );
    }

    // ============================================
    // FETCH CURRENT RAZORPAY ORDER
    // ============================================

    const order =
      await this._paymentReconciliationGateway.fetchOrder(
        recharge.razorpayOrderId,
      );

    StudentWalletRechargePolicy.validateOrder(
      recharge,

      order,
    );

    // ============================================
    // FETCH PAYMENTS ASSOCIATED WITH ORDER
    // ============================================

    const payments =
      await this._paymentReconciliationGateway.fetchOrderPayments(
        order.id,
      );

    const capturedPayments = payments.filter(
      (payment) =>
        payment.captured ||
        payment.status === "captured",
    );

    // ============================================
    // HANDLE UNPAID RECHARGE
    // ============================================

    if (
      (order.status === "created" ||
        order.status === "attempted") &&
      order.amountPaid === 0 &&
      order.amountDue === recharge.amount &&
      capturedPayments.length === 0
    ) {
      return "awaiting_payment";
    }

    // ============================================
    // VALIDATE PAID ORDER
    // ============================================

    if (
      order.status !== "paid" ||
      order.amountPaid !== recharge.amount ||
      order.amountDue !== 0
    ) {
      throw new Error(
        "Recharge order has an inconsistent payment state",
      );
    }

    // ============================================
    // REQUIRE ONE CAPTURED PAYMENT
    // ============================================

    if (capturedPayments.length !== 1) {
      throw new Error(
        "Recharge requires exactly one captured payment",
      );
    }

    const payment = capturedPayments[0];

    // ============================================
    // VALIDATE PAYMENT CAPTURE
    // ============================================

    if (
      !payment.captured ||
      payment.status !== "captured"
    ) {
      throw new Error(
        "Recharge payment capture could not be confirmed",
      );
    }

    // ============================================
    // PREVENT CREDITING REFUNDED PAYMENTS
    // ============================================

    if (
      payment.amountRefunded !== 0 ||
      payment.refundStatus !== null
    ) {
      throw new Error(
        "Recharge payment has refunded or unresolved funds",
      );
    }

    // ============================================
    // PREPARE VERIFIED PAYMENT EVIDENCE
    // ============================================

    const verifiedPayment: StudentWalletRechargeCreditPayment =
      {
        id: payment.id,

        orderId: payment.order_id,

        amount: payment.amount,

        currency: payment.currency,

        status: payment.status,
      };

    // ============================================
    // VALIDATE PAYMENT EVIDENCE
    // ============================================

    StudentWalletRechargePolicy.validatePayment(
      recharge,

      verifiedPayment,
    );

    // ============================================
    // RECOVER WALLET CREDIT
    // ============================================

    const result =
      await this._rechargeCreditTransaction.execute({
        rechargeId,

        userId: recharge.userId,

        payment: verifiedPayment,
      });

    return result.alreadyCredited
      ? "already_credited"
      : "credited";
  }
}