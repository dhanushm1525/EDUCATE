import mongoose, { ClientSession } from "mongoose";

import {
    CompletePaidEnrollmentInput,
    CompletePaidEnrollmentResult,
    IPaidEnrollmentTransaction,
} from "../../application/interfaces/services/IPaidEnrollmentTransaction";

import { EnrollmentStatus } from "../../domain/entities/Enrollment";

import { PaymentStatus } from "../../domain/entities/Payment";

import { PaymentAmountPolicy } from "../../domain/policies/PaymentAmountPolicy";

import { CourseStatus } from "../../shared/enums/CourseStatus";

import { CouponRedemptionStatus } from "../../shared/enums/CouponRedemptionStatus";

import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";

import { EarningStatus } from "../../shared/enums/EarningStatus";

import {
    PaymentModel,
    PaymentDocument,
} from "../database/models/PaymentModel";

import { EnrollmentModel } from "../database/models/EnrollmentModel";

import { CourseModel } from "../database/models/CourseModel";

import { WishlistModel } from "../database/models/WishlistModel";

import { CouponModel } from "../database/models/CouponModel";

import { CouponRedemptionModel } from "../database/models/CouponRedemptionModel";

import { PaymentPersistenceMapper } from "../mappers/PaymentPersistenceMapper";

import { EnrollmentPersistenceMapper } from "../mappers/EnrollmentPersistenceMapper";

import { IMongoTeacherEarningTransaction } from "./IMongoTeacherEarningTransaction";

export class MongoPaidEnrollmentTransaction
    implements IPaidEnrollmentTransaction {

    constructor(
        private readonly _teacherEarningTransaction:
            IMongoTeacherEarningTransaction,
    ) { }

    async execute(
        input: CompletePaidEnrollmentInput,
    ): Promise<CompletePaidEnrollmentResult> {

        const session =
            await mongoose.startSession();

        let result:
            CompletePaidEnrollmentResult | null = null;

        try {

            await session.withTransaction(async () => {

                // ============================================
                // FIND PAYMENT RECORD
                // ============================================

                const paymentDocument =
                    await PaymentModel.findById(
                        input.paymentRecordId,
                    ).session(session);

                if (!paymentDocument) {

                    throw new Error(
                        "Payment record not found",
                    );
                }

                // ============================================
                // MAP PAYMENT TO DOMAIN ENTITY
                // ============================================

                const domainPayment =
                    PaymentPersistenceMapper.toDomain(
                        paymentDocument,
                    );

                // ============================================
                // VALIDATE PAYMENT SOURCE
                // ============================================

                if (
                    domainPayment.sourceType !==
                    RevenueSourceType.COURSE
                ) {

                    throw new Error(
                        "Only course payments can activate course enrollment",
                    );
                }

                // ============================================
                // VALIDATE PAYMENT OWNERSHIP
                // ============================================

                if (
                    domainPayment.userId !==
                    input.userId ||

                    domainPayment.courseId !==
                    input.courseId
                ) {

                    throw new Error(
                        "Payment ownership or course mismatch",
                    );
                }

                // ============================================
                // HANDLE ALREADY COMPLETED PAYMENT
                // ============================================

                if (
                    paymentDocument.status ===
                    PaymentStatus.PAID
                ) {

                    if (
                        paymentDocument.razorpayPaymentId !==
                        input.razorpayPaymentId
                    ) {

                        throw new Error(
                            "Payment was completed with another payment ID",
                        );
                    }

                    // Validate coupon consistency without
                    // updating usage counters again.

                    await this._redeemCoupon(
                        paymentDocument,
                        session,
                        true,
                    );

                    const existingEnrollment =
                        await EnrollmentModel.findOne({
                            userId: input.userId,

                            courseId: input.courseId,
                        }).session(session);

                    if (
                        !existingEnrollment ||

                        existingEnrollment.status !==
                        EnrollmentStatus.ACTIVE
                    ) {

                        throw new Error(
                            "Paid payment exists without an active enrollment",
                        );
                    }

                    // Remove any remaining wishlist entry.

                    await WishlistModel.deleteOne(
                        {
                            userId: input.userId,

                            courseId: input.courseId,
                        },
                        {
                            session,
                        },
                    );

                    result = {

                        payment:
                            PaymentPersistenceMapper.toDomain(
                                paymentDocument,
                            ),

                        enrollment:
                            EnrollmentPersistenceMapper.toDomain(
                                existingEnrollment,
                            ),

                        alreadyCompleted: true,
                    };

                    return;
                }

                // ============================================
                // VALIDATE PAYMENT STATUS
                // ============================================

                if (
                    paymentDocument.status !==
                    PaymentStatus.CREATED &&

                    paymentDocument.status !==
                    PaymentStatus.PROCESSING
                ) {

                    throw new Error(
                        "Payment is not eligible for completion",
                    );
                }

                // ============================================
                // VALIDATE COURSE AVAILABILITY
                // ============================================

                const courseDocument =
                    await CourseModel.findOne({

                        _id: input.courseId,

                        status:
                            CourseStatus.PUBLISHED,

                    }).session(session);

                if (!courseDocument) {

                    throw new Error(
                        "Course is not available for enrollment",
                    );
                }

                // ============================================
                // FIND EXISTING ENROLLMENT
                // ============================================

                const existingEnrollment =
                    await EnrollmentModel.findOne({

                        userId: input.userId,

                        courseId: input.courseId,

                    }).session(session);

                let enrollmentDocument;

                // ============================================
                // HANDLE EXISTING ENROLLMENT
                // ============================================

                if (existingEnrollment) {

                    if (
                        existingEnrollment.status ===
                        EnrollmentStatus.ACTIVE
                    ) {

                        throw new Error(
                            "Captured payment for an existing active enrollment requires reconciliation",
                        );
                    }

                    // Activate pending or cancelled enrollment.

                    enrollmentDocument =
                        await EnrollmentModel.findOneAndUpdate(
                            {
                                _id: existingEnrollment._id,
                            },
                            {
                                $set: {

                                    status:
                                        EnrollmentStatus.ACTIVE,

                                    enrolledAt:
                                        new Date(),
                                },
                            },
                            {
                                new: true,

                                runValidators: true,

                                session,
                            },
                        );

                    if (!enrollmentDocument) {

                        throw new Error(
                            "Failed to activate enrollment",
                        );
                    }

                } else {

                    // ============================================
                    // CREATE NEW ACTIVE ENROLLMENT
                    // ============================================

                    const [createdEnrollment] =
                        await EnrollmentModel.create(
                            [
                                {
                                    userId:
                                        input.userId,

                                    courseId:
                                        input.courseId,

                                    status:
                                        EnrollmentStatus.ACTIVE,

                                    enrolledAt:
                                        new Date(),
                                },
                            ],
                            {
                                session,
                            },
                        );

                    enrollmentDocument =
                        createdEnrollment;
                }

                // ============================================
                // UPDATE COURSE STUDENT COUNT
                // ============================================

                const updatedCourse =
                    await CourseModel.findByIdAndUpdate(
                        input.courseId,
                        {
                            $inc: {
                                totalStudents: 1,
                            },
                        },
                        {
                            new: true,

                            session,
                        },
                    );

                if (!updatedCourse) {

                    throw new Error(
                        "Failed to update course student count",
                    );
                }

                // ============================================
                // REDEEM COUPON IF APPLICABLE
                // ============================================

                await this._redeemCoupon(
                    paymentDocument,
                    session,
                );

                // ============================================
                // MARK PAYMENT AS PAID
                // ============================================

                const updatedPayment =
                    await PaymentModel.findOneAndUpdate(
                        {
                            _id: input.paymentRecordId,

                            status: {
                                $in: [
                                    PaymentStatus.CREATED,

                                    PaymentStatus.PROCESSING,
                                ],
                            },
                        },
                        {
                            $set: {

                                status:
                                    PaymentStatus.PAID,

                                razorpayPaymentId:
                                    input.razorpayPaymentId,

                                paidAt:
                                    new Date(),
                            },
                        },
                        {
                            new: true,

                            runValidators: true,

                            session,
                        },
                    );

                if (!updatedPayment) {

                    throw new Error(
                        "Failed to complete payment record",
                    );
                }

                // ============================================
                // RECORD TEACHER EARNING AND WALLET CREDIT
                // ============================================

                await this._teacherEarningTransaction.execute(
                    {
                        paymentId:
                            updatedPayment._id.toString(),

                        sourceType:
                            RevenueSourceType.COURSE,

                        sourceId:
                            input.courseId,

                        teacherId:
                            courseDocument.teacherId.toString(),

                        learnerId:
                            input.userId,

                        grossAmount:
                            updatedPayment.amount,

                        currency:
                            updatedPayment.currency,

                        status:
                            EarningStatus.AVAILABLE,
                    },
                    session,
                );

                // ============================================
                // REMOVE COURSE FROM WISHLIST
                // ============================================

                await WishlistModel.deleteOne(
                    {
                        userId: input.userId,

                        courseId: input.courseId,
                    },
                    {
                        session,
                    },
                );

                // ============================================
                // PREPARE TRANSACTION RESULT
                // ============================================

                result = {

                    payment:
                        PaymentPersistenceMapper.toDomain(
                            updatedPayment,
                        ),

                    enrollment:
                        EnrollmentPersistenceMapper.toDomain(
                            enrollmentDocument,
                        ),

                    alreadyCompleted: false,
                };
            });

            // ============================================
            // VALIDATE TRANSACTION RESULT
            // ============================================

            if (!result) {

                throw new Error(
                    "Paid enrollment transaction did not complete",
                );
            }

            return result;

        } finally {

            await session.endSession();
        }
    }

    // ============================================
    // VALIDATE AND REDEEM COUPON
    // ============================================

    private async _redeemCoupon(
        payment: PaymentDocument,
        session: ClientSession,
        alreadyCompleted: boolean = false,
    ): Promise<void> {

        // ============================================
        // CHECK WHETHER PAYMENT HAS A COUPON
        // ============================================

        const hasCouponData =

            payment.couponId !== undefined ||

            payment.couponCode !== undefined ||

            payment.couponRedemptionId !== undefined ||

            (payment.discountAmount ?? 0) !== 0;

        if (!hasCouponData) {

            return;
        }

        // ============================================
        // VALIDATE COUPON REFERENCES
        // ============================================

        if (
            !payment.couponId ||

            !payment.couponCode ||

            !payment.couponRedemptionId ||

            payment.originalAmount === undefined ||

            payment.discountAmount === undefined ||

            payment.discountAmount <= 0
        ) {

            throw new Error(
                "Payment coupon information is incomplete",
            );
        }

        // ============================================
        // VALIDATE PAYMENT PRICING
        // ============================================

        PaymentAmountPolicy.validatePricing(
            payment.originalAmount,

            payment.discountAmount,

            payment.amount,
        );

        // ============================================
        // FIND COUPON RESERVATION
        // ============================================

        const redemption =
            await CouponRedemptionModel.findById(
                payment.couponRedemptionId,
            ).session(session);

        if (!redemption) {

            throw new Error(
                "Coupon reservation not found",
            );
        }

        // ============================================
        // VALIDATE PAYMENT AND RESERVATION LINK
        // ============================================

        if (
            redemption.paymentId?.toString() !==
            payment._id.toString() ||

            redemption.couponId.toString() !==
            payment.couponId.toString() ||

            redemption.userId.toString() !==
            payment.userId.toString() ||

            redemption.courseId.toString() !==
            payment.courseId?.toString() ||

            redemption.couponCode !==
            payment.couponCode ||

            redemption.originalAmount !==
            payment.originalAmount ||

            redemption.discountAmount !==
            payment.discountAmount ||

            redemption.finalAmount !==
            payment.amount
        ) {

            throw new Error(
                "Payment and coupon reservation mismatch",
            );
        }

        // ============================================
        // VALIDATE RESERVATION STATUS
        // ============================================

        const expectedStatus =
            alreadyCompleted

                ? CouponRedemptionStatus.REDEEMED

                : CouponRedemptionStatus.RESERVED;

        if (redemption.status !== expectedStatus) {

            throw new Error(
                "Coupon reservation status does not match payment status",
            );
        }

        // ============================================
        // IDEMPOTENCY - ALREADY REDEEMED
        // ============================================

        if (alreadyCompleted) {

            return;
        }

        // ============================================
        // MARK COUPON AS REDEEMED
        // ============================================

        const redeemedCoupon =
            await CouponRedemptionModel.findOneAndUpdate(
                {
                    _id: redemption._id,

                    paymentId: payment._id,

                    status:
                        CouponRedemptionStatus.RESERVED,
                },
                {
                    $set: {

                        status:
                            CouponRedemptionStatus.REDEEMED,

                        redeemedAt:
                            new Date(),
                    },
                },
                {
                    new: true,

                    runValidators: true,

                    session,
                },
            );

        if (!redeemedCoupon) {

            throw new Error(
                "Failed to redeem coupon reservation",
            );
        }

        // ============================================
        // UPDATE COUPON USAGE COUNTERS
        // ============================================

        const updatedCoupon =
            await CouponModel.findOneAndUpdate(
                {
                    _id: redemption.couponId,

                    reservedCount: {
                        $gt: 0,
                    },
                },
                {
                    $inc: {

                        reservedCount: -1,

                        usedCount: 1,

                        version: 1,
                    },
                },
                {
                    new: true,

                    runValidators: true,

                    session,
                },
            );

        if (!updatedCoupon) {

            throw new Error(
                "Failed to update coupon usage counters",
            );
        }
    }
}