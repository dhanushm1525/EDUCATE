import mongoose from "mongoose";

import {
    IAbandonCoursePaymentTransaction,
    AbandonCoursePaymentInput,
    AbandonCoursePaymentResult,
} from "../../application/interfaces/services/IAbandonCoursePaymentTransaction";

import { PaymentStatus } from "../../domain/entities/Payment";

import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";

import { PaymentMethod } from "../../shared/enums/PaymentMethod";

import { PaymentModel } from "../database/models/PaymentModel";

import { MongoCourseCheckoutGuard } from "./MongoCourseCheckoutGuard";

import { MongoCouponReleaseTransaction } from "./MongoCouponReleaseTransaction";

import { AppError } from "../../shared/errors/AppError";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoAbandonCoursePaymentTransaction
    implements IAbandonCoursePaymentTransaction
{
    constructor(
        private readonly _couponReleaseTransaction: Pick<
            MongoCouponReleaseTransaction,
            "releaseForAbandonedPayment"
        >,
    ) {}

    // ============================================
    // ABANDON COURSE PAYMENT
    // ============================================

    async execute(
        input: AbandonCoursePaymentInput,
    ): Promise<AbandonCoursePaymentResult> {
        // ============================================
        // VALIDATE PAYMENT IDENTITY
        // ============================================

        if (
            typeof input.paymentRecordId !== "string" ||
            !/^[a-f\d]{24}$/i.test(input.paymentRecordId)
        ) {
            throw new AppError(
                "Invalid payment identity",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const session = await mongoose.startSession();

        try {
            return await session.withTransaction(
                async (): Promise<AbandonCoursePaymentResult> => {
                    // ============================================
                    // ACQUIRE COURSE CHECKOUT GUARD
                    // ============================================

                    await MongoCourseCheckoutGuard.acquire(
                        input.userId,

                        input.courseId,

                        session,
                    );

                    // ============================================
                    // FIND EXISTING PAYMENT
                    // ============================================

                    const payment =
                        await PaymentModel.findById(
                            input.paymentRecordId,
                        )
                            .session(session)
                            .exec();

                    if (!payment) {
                        throw new AppError(
                            "Payment record not found",
                            HttpStatusCode.NOT_FOUND,
                        );
                    }

                    // ============================================
                    // VALIDATE PAYMENT OWNERSHIP
                    // ============================================

                    if (
                        payment.userId.toString() !==
                            input.userId.toLowerCase() ||
                        payment.courseId?.toString() !==
                            input.courseId.toLowerCase()
                    ) {
                        throw new AppError(
                            "Payment ownership or course mismatch",
                            HttpStatusCode.FORBIDDEN,
                        );
                    }

                    // ============================================
                    // VALIDATE PAYMENT SOURCE AND METHOD
                    // ============================================

                    if (
                        payment.sourceType !==
                            RevenueSourceType.COURSE ||
                        (
                            payment.paymentMethod !== undefined &&
                            payment.paymentMethod !==
                                PaymentMethod.RAZORPAY
                        ) ||
                        !payment.razorpayOrderId
                    ) {
                        throw new AppError(
                            "Only Razorpay course payments can be abandoned",
                            HttpStatusCode.CONFLICT,
                        );
                    }

                    // ============================================
                    // HANDLE ALREADY ABANDONED PAYMENT
                    // ============================================

                    if (
                        payment.status ===
                        PaymentStatus.ABANDONED
                    ) {
                        return "already_abandoned";
                    }

                    // ============================================
                    // VALIDATE CURRENT PAYMENT STATUS
                    // ============================================

                    if (
                        payment.status !== PaymentStatus.CREATED &&
                        payment.status !== PaymentStatus.PROCESSING
                    ) {
                        return "state_changed";
                    }

                    // A linked gateway payment requires
                    // reconciliation before abandonment.

                    if (payment.razorpayPaymentId) {
                        return "state_changed";
                    }

                    // ============================================
                    // MARK PAYMENT AS ABANDONED
                    // ============================================

                    const now = new Date();

                    const abandonedPayment =
                        await PaymentModel.findOneAndUpdate(
                            {
                                _id: payment._id,

                                status: payment.status,

                                razorpayOrderId:
                                    payment.razorpayOrderId,

                                razorpayPaymentId: {
                                    $exists: false,
                                },
                            },
                            {
                                $set: {
                                    status:
                                        PaymentStatus.ABANDONED,

                                    abandonedAt: now,

                                    nextAbandonedReconciliationAt: now,
                                },
                            },
                            {
                                returnDocument: "after",

                                runValidators: true,

                                session,
                            },
                        );

                    if (!abandonedPayment) {
                        return "state_changed";
                    }

                    // ============================================
                    // RELEASE ASSOCIATED COUPON RESERVATION
                    // ============================================

                    await this._couponReleaseTransaction
                        .releaseForAbandonedPayment(
                            payment._id.toString(),

                            session,
                        );

                    // ============================================
                    // RETURN SUCCESS
                    // ============================================

                    return "abandoned";
                },
            );
        } finally {
            await session.endSession();
        }
    }
}