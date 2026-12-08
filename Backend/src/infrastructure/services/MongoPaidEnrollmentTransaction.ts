import mongoose from "mongoose";

import {
    CompletePaidEnrollmentInput,
    CompletePaidEnrollmentResult,
    IPaidEnrollmentTransaction,
} from "../../application/interfaces/services/IPaidEnrollmentTransaction";

import { EnrollmentStatus } from "../../domain/entities/Enrollment";
import { PaymentStatus } from "../../domain/entities/Payment";

import { CourseStatus } from "../../shared/enums/CourseStatus";

import { PaymentModel } from "../database/models/PaymentModel";
import { EnrollmentModel } from "../database/models/EnrollmentModel";
import { CourseModel } from "../database/models/CourseModel";
import { WishlistModel } from "../database/models/WishlistModel";

import { PaymentPersistenceMapper } from "../mappers/PaymentPersistenceMapper";
import { EnrollmentPersistenceMapper } from "../mappers/EnrollmentPersistenceMapper";

export class MongoPaidEnrollmentTransaction
    implements IPaidEnrollmentTransaction {

    async execute(
        input: CompletePaidEnrollmentInput,
    ): Promise<CompletePaidEnrollmentResult> {

        const session = await mongoose.startSession();

        let result: CompletePaidEnrollmentResult | null = null;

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
                // VALIDATE PAYMENT OWNERSHIP
                // ============================================

                if (
                    paymentDocument.userId.toString() !== input.userId ||
                    paymentDocument.courseId.toString() !== input.courseId
                ) {
                    throw new Error(
                        "Payment ownership or course mismatch",
                    );
                }

                // ============================================
                // IDEMPOTENCY - ALREADY COMPLETED PAYMENT
                // ============================================

                if (
                    paymentDocument.status === PaymentStatus.PAID
                ) {

                    if (
                        paymentDocument.razorpayPaymentId !==
                        input.razorpayPaymentId
                    ) {
                        throw new Error(
                            "Payment was completed with another payment ID",
                        );
                    }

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

                    // ============================================
                    // REMOVE REMAINING WISHLIST ENTRY
                    // ============================================

                    await WishlistModel.deleteOne(
                        {
                            userId: input.userId,
                            courseId: input.courseId,
                        },
                        { session },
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
                    paymentDocument.status !== PaymentStatus.CREATED &&
                    paymentDocument.status !== PaymentStatus.PROCESSING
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
                        status: CourseStatus.PUBLISHED,
                    }).session(session);

                if (!courseDocument) {
                    throw new Error(
                        "Course is not available for enrollment",
                    );
                }

                // ============================================
                // CHECK EXISTING ENROLLMENT
                // ============================================

                const existingEnrollment =
                    await EnrollmentModel.findOne({
                        userId: input.userId,
                        courseId: input.courseId,
                    }).session(session);

                let enrollmentDocument;

                let shouldIncrementStudentCount = false;

                // ============================================
                // HANDLE EXISTING ENROLLMENT
                // ============================================

                if (existingEnrollment) {

                    if (
                        existingEnrollment.status ===
                        EnrollmentStatus.ACTIVE
                    ) {

                        // Do not increment student count again.
                        enrollmentDocument = existingEnrollment;

                    } else {

                        // Activate pending or cancelled enrollment.
                        enrollmentDocument =
                            await EnrollmentModel.findOneAndUpdate(
                                {
                                    _id: existingEnrollment._id,
                                },
                                {
                                    $set: {
                                        status: EnrollmentStatus.ACTIVE,
                                        enrolledAt: new Date(),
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

                        shouldIncrementStudentCount = true;
                    }

                } else {

                    // ============================================
                    // CREATE NEW ACTIVE ENROLLMENT
                    // ============================================

                    const [createdEnrollment] =
                        await EnrollmentModel.create(
                            [
                                {
                                    userId: input.userId,
                                    courseId: input.courseId,
                                    status: EnrollmentStatus.ACTIVE,
                                    enrolledAt: new Date(),
                                },
                            ],
                            { session },
                        );

                    enrollmentDocument = createdEnrollment;

                    shouldIncrementStudentCount = true;
                }

                // ============================================
                // UPDATE COURSE STUDENT COUNT
                // ============================================

                if (shouldIncrementStudentCount) {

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
                }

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
                                status: PaymentStatus.PAID,

                                razorpayPaymentId:
                                    input.razorpayPaymentId,

                                paidAt: new Date(),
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
                // REMOVE COURSE FROM WISHLIST
                // ============================================

                await WishlistModel.deleteOne(
                    {
                        userId: input.userId,
                        courseId: input.courseId,
                    },
                    { session },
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

            // ============================================
            // CLOSE DATABASE SESSION
            // ============================================

            await session.endSession();
        }
    }
}