import { IAssignmentRepository } from "../../../domain/repositories/courseRepositories/IAssingmentRepository";
import { ILessonRepository } from "../../../domain/repositories/courseRepositories/ILessonRepository";
import { IChapterRepository } from "../../../domain/repositories/courseRepositories/IChapterRepository";
import { ICourseRepository } from "../../../domain/repositories/courseRepositories/ICourseRepository";
import { IEnrollmentRepository } from "../../../domain/repositories/courseRepositories/IEnrollmentRepository";
import { IAssignmentSubmissionRepository } from "../../../domain/repositories/courseRepositories/IAssignmentSubmissionRepository";

import { SubmissionStatus } from "../../../domain/entities/AssignmentSubmission";

import { EnrollmentStatus } from "../../../domain/entities/Enrollment";

import { StudentAssignmentDTO } from "../../dtos/assingment/StudentAssignmentDTO";
import { IGetStudentAssignmentUseCase } from "../../interfaces/assingment/IGetStudentAssignmentUseCase";
import { StudentAssignmentMapper } from "../../mappers/StudentAssignmentMapper";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetStudentAssignmentUseCase
  implements IGetStudentAssignmentUseCase {
  constructor(
    private readonly _assignmentRepository: IAssignmentRepository,

    private readonly _lessonRepository: ILessonRepository,

    private readonly _chapterRepository: IChapterRepository,

    private readonly _courseRepository: ICourseRepository,

    private readonly _enrollmentRepository: IEnrollmentRepository,

    private readonly _submissionRepository: IAssignmentSubmissionRepository,
  ) { }

  async execute(
    lessonId: string,
    userId: string,
  ): Promise<StudentAssignmentDTO> {
    // ============================================
    // VALIDATE IDS
    // ============================================

    const objectIdPattern = /^[a-f\d]{24}$/i;

    if (
      !objectIdPattern.test(lessonId) ||
      !objectIdPattern.test(userId)
    ) {
      throw new AppError(
        "Invalid lesson ID or user ID",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    // ============================================
    // FIND LESSON
    // ============================================

    const lesson =
      await this._lessonRepository.findById(lessonId);

    if (!lesson) {
      throw new AppError(
        "Lesson not found",
        HttpStatusCode.NOT_FOUND,
      );
    }

    // ============================================
    // FIND CHAPTER
    // ============================================

    const chapter =
      await this._chapterRepository.findById(
        lesson.chapterId,
      );

    if (!chapter) {
      throw new AppError(
        "Chapter not found",
        HttpStatusCode.NOT_FOUND,
      );
    }

    // ============================================
    // FIND COURSE
    // ============================================

    const course =
      await this._courseRepository.findById(
        chapter.courseId,
      );

    if (!course) {
      throw new AppError(
        "Course not found",
        HttpStatusCode.NOT_FOUND,
      );
    }

    // ============================================
    // VERIFY ACTIVE ENROLLMENT
    // ============================================

    const enrollment =
      await this._enrollmentRepository.findByUserAndCourse(
        userId,
        chapter.courseId,
      );

    if (
      !enrollment ||
      enrollment.status !== EnrollmentStatus.ACTIVE
    ) {
      throw new AppError(
        "You must be actively enrolled in this course to access the assignment",
        HttpStatusCode.FORBIDDEN,
      );
    }

    // ============================================
    // FIND ASSIGNMENT
    // ============================================

    const assignment =
      await this._assignmentRepository.findByLessonId(
        lessonId,
      );

    if (!assignment || !assignment.assignmentId) {
      throw new AppError(
        "Assignment not found",
        HttpStatusCode.NOT_FOUND,
      );
    }

    const now = new Date();

    // ============================================
    // RETRIEVE PREVIOUS ATTEMPTS
    // ============================================

    const submissions =
      await this._submissionRepository.findByAssignmentAndUser(
        assignment.assignmentId,
        userId,
      );

    // ============================================
    // FIND ACTIVE ATTEMPT
    // ============================================

    let activeAttempt =
      await this._submissionRepository.findActiveAttempt(
        assignment.assignmentId,
        userId,
      );

    // ============================================
    // CHECK INDIVIDUAL ATTEMPT EXPIRY
    // ============================================

    if (activeAttempt) {
      const attemptExpired =
        activeAttempt.expiresAt !== undefined &&
        now.getTime() >=
        activeAttempt.expiresAt.getTime();

      if (attemptExpired) {
        if (!activeAttempt.submissionId) {
          throw new AppError(
            "Active attempt has an invalid submission ID",
            HttpStatusCode.INTERNAL_SERVER_ERROR,
          );
        }

        await this._submissionRepository.update(
          activeAttempt.submissionId,
          {
            ...activeAttempt,

            status: SubmissionStatus.EXPIRED,

            updatedAt: now,
          },
        );

        activeAttempt = null;
      }
    }

    // ============================================
    // CALCULATE REMAINING ATTEMPTS
    // ============================================

    const attemptsUsed = submissions.length;

    const attemptsRemaining =
      assignment.attemptsAllowed === undefined
        ? null
        : Math.max(
          assignment.attemptsAllowed - attemptsUsed,
          0,
        );

    // ============================================
    // DETERMINE ASSIGNMENT AVAILABILITY
    // ============================================

    const canAttempt =
      activeAttempt !== null ||
      attemptsRemaining === null ||
      attemptsRemaining > 0;


    // ============================================
    // RETURN STUDENT ASSIGNMENT
    // ============================================

    return StudentAssignmentMapper.toDTO(
      assignment,

      attemptsUsed,

      attemptsRemaining,

      canAttempt,

      activeAttempt,
    );
  }
}