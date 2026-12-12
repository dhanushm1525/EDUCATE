import {
    BasePayment,
    Payment,
} from "../../domain/entities/Payment";

import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";

import { PaymentDocument } from "../database/models/PaymentModel";

export class PaymentPersistenceMapper {

    // ============================================
    // DATABASE DOCUMENT TO DOMAIN ENTITY
    // ============================================

    static toDomain(
        document: PaymentDocument,
    ): Payment {

        const basePayment: BasePayment = {
            paymentId:
                document._id.toString(),

            userId:
                document.userId.toString(),

            sourceId:
                this.resolveSourceId(document),

            razorpayOrderId:
                document.razorpayOrderId,

            razorpayPaymentId:
                document.razorpayPaymentId,

            originalAmount:
                document.originalAmount ??
                document.amount,

            discountAmount:
                document.discountAmount ?? 0,

            amount: document.amount,
            currency: document.currency,

            status: document.status,

            failureReason:
                document.failureReason,

            paidAt: document.paidAt,

            createdAt: document.createdAt,
            updatedAt: document.updatedAt,
        };

        const sourceType =
            this.resolveSourceType(document);

        // ============================================
        // COURSE PAYMENT
        // ============================================

        if (
            sourceType ===
            RevenueSourceType.COURSE
        ) {

            if (
                !document.courseId ||

                document.courseId.toString() !==
                basePayment.sourceId ||

                document.liveSessionId !== undefined ||

                document.bookingId !== undefined ||

                document.reservationAttemptId !== undefined
            ) {
                throw new Error(
                    "Invalid course payment source",
                );
            }

            return {
                ...basePayment,

                sourceType:
                    RevenueSourceType.COURSE,

                courseId:
                    document.courseId.toString(),

                couponId:
                    document.couponId?.toString(),

                couponCode:
                    document.couponCode,

                couponRedemptionId:
                    document.couponRedemptionId?.toString(),
            };
        }

        // ============================================
        // LIVE SESSION PAYMENT
        // ============================================

        if (
            sourceType ===
            RevenueSourceType.LIVE_CLASS
        ) {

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

                basePayment.originalAmount !==
                basePayment.amount
            ) {
                throw new Error(
                    "Invalid live session payment source",
                );
            }

            return {
                ...basePayment,

                sourceType:
                    RevenueSourceType.LIVE_CLASS,

                liveSessionId:
                    document.liveSessionId.toString(),

                bookingId:
                    document.bookingId.toString(),

                reservationAttemptId:
                    document.reservationAttemptId,
            };
        }

        throw new Error(
            "Unsupported payment source type",
        );
    }

    // ============================================
    // RESOLVE SOURCE TYPE
    // ============================================

    private static resolveSourceType(
        document: PaymentDocument,
    ): RevenueSourceType {

        if (
            document.sourceType ===
            RevenueSourceType.COURSE ||

            document.sourceType ===
            RevenueSourceType.LIVE_CLASS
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

            document.reservationAttemptId === undefined
        ) {
            return RevenueSourceType.COURSE;
        }

        throw new Error(
            "Payment source type is missing or invalid",
        );
    }

    // ============================================
    // RESOLVE SOURCE ID
    // ============================================

    private static resolveSourceId(
        document: PaymentDocument,
    ): string {

        if (document.sourceId) {
            return document.sourceId.toString();
        }

        if (
            document.sourceType === undefined &&

            this.resolveSourceType(document) ===
            RevenueSourceType.COURSE &&

            document.courseId
        ) {
            return document.courseId.toString();
        }

        throw new Error(
            "Payment source ID is missing",
        );
    }

    // ============================================
    // DOMAIN ENTITY TO DATABASE DOCUMENT
    // ============================================

    static toPersistence(
        payment: Payment,
    ) {

        const commonData = {
            userId: payment.userId,

            sourceType: payment.sourceType,
            sourceId: payment.sourceId,

            razorpayOrderId:
                payment.razorpayOrderId,

            razorpayPaymentId:
                payment.razorpayPaymentId,

            originalAmount:
                payment.originalAmount ??
                payment.amount,

            discountAmount:
                payment.discountAmount ?? 0,

            amount: payment.amount,
            currency: payment.currency,

            status: payment.status,

            failureReason:
                payment.failureReason,

            paidAt: payment.paidAt,
        };

        if (
            payment.sourceType ===
            RevenueSourceType.COURSE
        ) {
            return {
                ...commonData,

                courseId: payment.courseId,

                couponId: payment.couponId,

                couponCode: payment.couponCode,

                couponRedemptionId:
                    payment.couponRedemptionId,
            };
        }

        return {
            ...commonData,

            liveSessionId:
                payment.liveSessionId,

            bookingId:
                payment.bookingId,

            reservationAttemptId:
                payment.reservationAttemptId,
        };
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

        if (
            payment.razorpayPaymentId !== undefined
        ) {
            updateData.razorpayPaymentId =
                payment.razorpayPaymentId;
        }

        if (payment.status !== undefined) {
            updateData.status =
                payment.status;
        }

        if (payment.failureReason !== undefined) {
            updateData.failureReason =
                payment.failureReason;
        }

        if (payment.paidAt !== undefined) {
            updateData.paidAt =
                payment.paidAt;
        }

        return updateData;
    }
}