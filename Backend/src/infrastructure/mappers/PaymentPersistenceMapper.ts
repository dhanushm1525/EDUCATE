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

            originalAmount:
                document.originalAmount ?? document.amount,

            discountAmount:
                document.discountAmount ?? 0,

            amount: document.amount,
            currency: document.currency,

            couponId:
                document.couponId?.toString(),

            couponCode:
                document.couponCode,

            couponRedemptionId:
                document.couponRedemptionId?.toString(),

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

            originalAmount:
                payment.originalAmount ?? payment.amount,

            discountAmount:
                payment.discountAmount ?? 0,

            amount: payment.amount,
            currency: payment.currency,

            couponId: payment.couponId,
            couponCode: payment.couponCode,
            couponRedemptionId:
                payment.couponRedemptionId,

            status: payment.status,

            failureReason: payment.failureReason,
            paidAt: payment.paidAt,
        };
    }

    static toPersistenceUpdate(
        payment: Partial<Payment>,
    ) {
        const updateData: {
            razorpayPaymentId?: string;
            status?: Payment["status"];
            failureReason?: string;
            paidAt?: Date;
        } = {};

        if (payment.razorpayPaymentId !== undefined) {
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