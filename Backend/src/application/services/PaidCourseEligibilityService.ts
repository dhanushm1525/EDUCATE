import {
    IPaidCourseEligibilityService,
    EligiblePaidCourse,
} from "../interfaces/services/IPaidCourseEligibilityService";

import { ICourseRepository } from "../../domain/repositories/courseRepositories/ICourseRepository";

import { IEnrollmentRepository } from "../../domain/repositories/courseRepositories/IEnrollmentRepository";

import { EnrollmentStatus } from "../../domain/entities/Enrollment";

import { CourseStatus } from "../../shared/enums/CourseStatus";

import { AppError } from "../../shared/errors/AppError";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class PaidCourseEligibilityService
    implements IPaidCourseEligibilityService
{
    constructor(
        private readonly _courseRepository: ICourseRepository,
        private readonly _enrollmentRepository: IEnrollmentRepository,
    ) {}

    async validate(
        userId: string,
        courseId: string,
    ): Promise<EligiblePaidCourse> {
        const objectIdPattern = /^[a-f\d]{24}$/i;

        if (
            !objectIdPattern.test(userId) ||
            !objectIdPattern.test(courseId)
        ) {
            throw new AppError(
                "Invalid user ID or course ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const course =
            await this._courseRepository.findPublishedById(
                courseId,
            );

        if (
            !course ||
            course.status !== CourseStatus.PUBLISHED
        ) {
            throw new AppError(
                "Course is not available for purchase",
                HttpStatusCode.NOT_FOUND,
            );
        }

        if (
            course.teacherId.toLowerCase() ===
            userId.toLowerCase()
        ) {
            throw new AppError(
                "You cannot purchase your own course",
                HttpStatusCode.FORBIDDEN,
            );
        }

        if (
            !Number.isFinite(course.finalPrice) ||
            course.finalPrice <= 0
        ) {
            throw new AppError(
                "This course is free. Use free enrollment instead.",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const existingEnrollment =
            await this._enrollmentRepository.findByUserAndCourse(
                userId,
                courseId,
            );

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

        const amount = Math.round(
            course.finalPrice * 100,
        );

        if (
            !Number.isSafeInteger(amount) ||
            amount <= 0
        ) {
            throw new AppError(
                "Invalid course price",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        return {
            course,
            amount,
        };
    }
}