import {
    ClientSession,
    Types,
} from "mongoose";

import { CourseCheckoutGuardModel } from "../database/models/CourseCheckoutGuardModel";

import { EnrollmentModel } from "../database/models/EnrollmentModel";

import { PaymentModel } from "../database/models/PaymentModel";

import { EnrollmentStatus } from "../../domain/entities/Enrollment";

import { PaymentStatus } from "../../domain/entities/Payment";

import { AppError } from "../../shared/errors/AppError";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoCourseCheckoutGuard {
    // ============================================
    // ACQUIRE COURSE CHECKOUT GUARD
    // ============================================

    static async acquire(
        userId: string,

        courseId: string,

        session: ClientSession,
    ): Promise<void> {
        // ============================================
        // REQUIRE ACTIVE TRANSACTION
        // ============================================

        if (!session.inTransaction()) {
            throw new Error(
                "Course checkout guard requires an active database transaction",
            );
        }

        // ============================================
        // VALIDATE CHECKOUT IDENTITY
        // ============================================

        const objectIdPattern =
            /^[a-f\d]{24}$/i;

        if (
            typeof userId !== "string" ||
            !objectIdPattern.test(userId) ||
            typeof courseId !== "string" ||
            !objectIdPattern.test(courseId)
        ) {
            throw new AppError(
                "Invalid course checkout identity",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        // ============================================
        // ACQUIRE TRANSACTION-SCOPED WRITE GUARD
        // ============================================

        const guard =
            await CourseCheckoutGuardModel.findOneAndUpdate(
                {
                    userId:
                        new Types.ObjectId(userId),

                    courseId:
                        new Types.ObjectId(courseId),
                },
                {
                    $inc: {
                        version: 1,
                    },
                },
                {
                    upsert: true,

                    returnDocument: "after",

                    setDefaultsOnInsert: false,

                    runValidators: true,

                    session,
                },
            ).exec();

        if (!guard) {
            throw new AppError(
                "Unable to initialize course checkout",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // VALIDATE GUARD VERSION
        // ============================================

        if (
            !Number.isSafeInteger(guard.version) ||
            guard.version <= 0
        ) {
            throw new Error(
                "Invalid course checkout guard version",
            );
        }
    }

    // ============================================
    // VALIDATE RAZORPAY CHECKOUT PERSISTENCE
    // ============================================

    static async assertRazorpayCheckoutAllowed(
        userId: string,

        courseId: string,

        session: ClientSession,
    ): Promise<void> {
        // Acquire the same guard used by wallet purchases.

        await this.acquire(
            userId,

            courseId,

            session,
        );

        // ============================================
        // CHECK EXISTING ENROLLMENT
        // ============================================

        const existingEnrollment =
            await EnrollmentModel.findOne({
                userId,

                courseId,
            })
                .session(session)
                .exec();

        if (
            existingEnrollment?.status ===
            EnrollmentStatus.ACTIVE
        ) {
            throw new AppError(
                "You are already enrolled in this course",
                HttpStatusCode.CONFLICT,
            );
        }

        if (
            existingEnrollment?.status ===
            EnrollmentStatus.PENDING
        ) {
            throw new AppError(
                "An enrollment for this course is already pending",
                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // CHECK EXISTING COMPLETED PAYMENT
        // ============================================

        const completedPayment =
            await PaymentModel.exists({
                userId,

                courseId,

                status:
                    PaymentStatus.PAID,
            })
                .session(session)
                .exec();

        if (completedPayment) {
            throw new AppError(
                "A completed payment already exists for this course",
                HttpStatusCode.CONFLICT,
            );
        }
    }
}