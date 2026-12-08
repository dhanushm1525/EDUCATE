import {
  Enrollment,
  EnrollmentStatus,
} from "../../../domain/entities/Enrollment";

import { IEnrollmentRepository } from "../../../domain/repositories/courseRepositories/IEnrollmentRepository";
import { ICourseRepository } from "../../../domain/repositories/courseRepositories/ICourseRepository";

import { IEnrollInCourseUseCase } from "../../interfaces/enrollment/IEnrollInCourseUseCase";

import { IFreeEnrollmentTransaction } from "../../interfaces/services/IFreeEnrollmentTransaction";

import { CourseStatus } from "../../../shared/enums/CourseStatus";
import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class EnrollInCourseUseCase
  implements IEnrollInCourseUseCase {

  constructor(
    private readonly _enrollmentRepository: IEnrollmentRepository,

    private readonly _courseRepository: ICourseRepository,

    private readonly _freeEnrollmentTransaction: IFreeEnrollmentTransaction,
  ) { }

  async execute(
    userId: string,
    courseId: string,
  ): Promise<Enrollment> {

    // ============================================
    // VALIDATE IDS
    // ============================================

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

    // ============================================
    // VALIDATE COURSE
    // ============================================

    const course =
      await this._courseRepository.findById(courseId);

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

    if (course.teacherId === userId) {
      throw new AppError(
        "You cannot enroll in your own course",
        HttpStatusCode.FORBIDDEN,
      );
    }

    // ============================================
    // CHECK EXISTING ENROLLMENT
    // ============================================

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

    // ============================================
    // PAID COURSE VALIDATION
    // ============================================

    if (course.finalPrice > 0) {
      throw new AppError(
        "This course requires payment. Please complete checkout.",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    // ============================================
    // COMPLETE FREE ENROLLMENT ATOMICALLY
    // ============================================

    return this._freeEnrollmentTransaction.execute({
      userId,
      courseId,
    });
  }
}