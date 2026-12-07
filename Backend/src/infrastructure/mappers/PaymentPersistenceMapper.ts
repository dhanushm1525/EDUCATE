
import { Payment } from "../../domain/entities/Payment";
import { PaymentDocument } from "../database/models/PaymentModel";

export class PaymentPersistenceMapper {
  static toDomain(document: PaymentDocument): Payment {
    return {
      paymentId: document._id.toString(),
      userId: document.userId.toString(),
      courseId: document.courseId.toString(),
      razorpayOrderId: document.razorpayOrderId,
      razorpayPaymentId: document.razorpayPaymentId,
      amount: document.amount,
      currency: document.currency,
      status: document.status,
      failureReason: document.failureReason,
      paidAt: document.paidAt,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
    };
  }

  static toPersistence(payment: Payment) {
    return {
      userId: payment.userId,
      courseId: payment.courseId,
      razorpayOrderId: payment.razorpayOrderId,
      razorpayPaymentId: payment.razorpayPaymentId,
      amount: payment.amount,
      currency: payment.currency,
      status: payment.status,
      failureReason: payment.failureReason,
      paidAt: payment.paidAt,
    };
  }

  static toPersistenceUpdate(payment: Partial<Payment>) {
    const {
      paymentId: _paymentId,
      userId: _userId,
      courseId: _courseId,
      razorpayOrderId: _razorpayOrderId,
      amount: _amount,
      currency: _currency,
      createdAt: _createdAt,
      updatedAt: _updatedAt,
      ...updateData
    } = payment;

    return updateData;
  }
}
