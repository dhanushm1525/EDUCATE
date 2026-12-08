import mongoose from "mongoose";

import {
    CompleteFreeEnrollmentInput,
    IFreeEnrollmentTransaction,
} from "../../application/interfaces/services/IFreeEnrollmentTransaction";

import {
    Enrollment,
    EnrollmentStatus,
} from "../../domain/entities/Enrollment";

import { CourseStatus } from "../../shared/enums/CourseStatus";

import { AppError } from "../../shared/errors/AppError";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

import { EnrollmentModel } from "../database/models/EnrollmentModel";
import { CourseModel } from "../database/models/CourseModel";
import { WishlistModel } from "../database/models/WishlistModel";

import { EnrollmentPersistenceMapper } from "../mappers/EnrollmentPersistenceMapper";

export class MongoFreeEnrollmentTransaction
    implements IFreeEnrollmentTransaction {

    async execute(
        input: CompleteFreeEnrollmentInput,
    ): Promise<Enrollment> {

        const { userId, courseId } = input;

        const session = await mongoose.startSession();

        try {

            const result = await session.withTransaction(
                async (): Promise<Enrollment> => {

                    // ============================================
                    // VALIDATE COURSE
                    // ============================================

                    const course = await CourseModel.findById(
                        courseId,
                    ).session(session);

                    if (!course) {
                        throw new AppError(
                            "Course not found",
                            HttpStatusCode.NOT_FOUND,
                        );
                    }

                    if (course.status !== CourseStatus.PUBLISHED) {
                        throw new AppError(
                            "This course is not available for enrollment",
                            HttpStatusCode.BAD_REQUEST,
                        );
                    }

                    if (course.teacherId.toString() === userId) {
                        throw new AppError(
                            "You cannot enroll in your own course",
                            HttpStatusCode.FORBIDDEN,
                        );
                    }

                    if (course.finalPrice > 0) {
                        throw new AppError(
                            "This course requires payment",
                            HttpStatusCode.BAD_REQUEST,
                        );
                    }

                    // ============================================
                    // CHECK EXISTING ENROLLMENT
                    // ============================================

                    const existingEnrollment =
                        await EnrollmentModel.findOne({
                            userId,
                            courseId,
                        }).session(session);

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

                    let enrollmentDocument;

                    const now = new Date();

                    // ============================================
                    // REACTIVATE CANCELLED ENROLLMENT
                    // ============================================

                    if (existingEnrollment) {

                        enrollmentDocument =
                            await EnrollmentModel.findOneAndUpdate(
                                {
                                    _id: existingEnrollment._id,
                                    status: EnrollmentStatus.CANCELLED,
                                },
                                {
                                    $set: {
                                        status: EnrollmentStatus.ACTIVE,
                                        enrolledAt: now,
                                    },
                                },
                                {
                                    new: true,
                                    runValidators: true,
                                    session,
                                },
                            );

                        if (!enrollmentDocument) {
                            throw new AppError(
                                "Failed to reactivate enrollment",
                                HttpStatusCode.CONFLICT,
                            );
                        }

                    } else {

                        // ============================================
                        // CREATE ACTIVE ENROLLMENT
                        // ============================================

                        const [createdEnrollment] =
                            await EnrollmentModel.create(
                                [
                                    {
                                        userId,
                                        courseId,
                                        status: EnrollmentStatus.ACTIVE,
                                        enrolledAt: now,
                                    },
                                ],
                                { session },
                            );

                        enrollmentDocument = createdEnrollment;
                    }

                    // ============================================
                    // UPDATE COURSE STUDENT COUNT
                    // ============================================

                    const updatedCourse =
                        await CourseModel.findOneAndUpdate(
                            {
                                _id: courseId,
                                status: CourseStatus.PUBLISHED,
                                finalPrice: { $lte: 0 },
                            },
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
                        throw new AppError(
                            "Course is no longer available for free enrollment",
                            HttpStatusCode.CONFLICT,
                        );
                    }

                    // ============================================
                    // REMOVE COURSE FROM WISHLIST
                    // ============================================

                    await WishlistModel.deleteOne(
                        {
                            userId,
                            courseId,
                        },
                        { session },
                    );

                    // ============================================
                    // RETURN ENROLLMENT
                    // ============================================

                    return EnrollmentPersistenceMapper.toDomain(
                        enrollmentDocument,
                    );
                },
            );

            return result;

        } catch (error: unknown) {

            if (
                typeof error === "object" &&
                error !== null &&
                "code" in error &&
                error.code === 11000
            ) {
                throw new AppError(
                    "You are already enrolled in this course",
                    HttpStatusCode.CONFLICT,
                );
            }

            throw error;

        } finally {

            await session.endSession();
        }
    }
}