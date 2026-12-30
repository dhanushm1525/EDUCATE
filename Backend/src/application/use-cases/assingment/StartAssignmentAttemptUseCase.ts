import {
  AssignmentSubmission,
  SubmissionStatus,
} from "../../../domain/entities/AssignmentSubmission";
import { EnrollmentStatus } from "../../../domain/entities/Enrollment";
import { IAssignmentRepository } from "../../../domain/repositories/courseRepositories/IAssingmentRepository";
import { ILessonRepository } from "../../../domain/repositories/courseRepositories/ILessonRepository";
import { IChapterRepository } from "../../../domain/repositories/courseRepositories/IChapterRepository";
import { ICourseRepository } from "../../../domain/repositories/courseRepositories/ICourseRepository";
import { IEnrollmentRepository } from "../../../domain/repositories/courseRepositories/IEnrollmentRepository";
import { IAssignmentSubmissionRepository } from "../../../domain/repositories/courseRepositories/IAssignmentSubmissionRepository";
import { IStartAssignmentAttemptUseCase } from "../../interfaces/assingment/IStartAssignmentAttemptUseCase";
import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const MONGO_DUPLICATE_KEY_CODE = 11000;

export class StartAssignmentAttemptUseCase
  implements IStartAssignmentAttemptUseCase {
  constructor(
    private readonly _assignmentRepository: IAssignmentRepository,
    private readonly _lessonRepository: ILessonRepository,
    private readonly _chapterRepository: IChapterRepository,
    private readonly _courseRepository: ICourseRepository,
    private readonly _enrollmentRepository: IEnrollmentRepository,
    private readonly _submissionRepository: IAssignmentSubmissionRepository,
  ) { }

  async execute(
    assignmentId: string,
    userId: string,
  ): Promise<AssignmentSubmission> {
    if (
      !OBJECT_ID_PATTERN.test(assignmentId) ||
      !OBJECT_ID_PATTERN.test(userId)
    ) {
      throw new AppError(
        "Invalid assignment ID or user ID",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    const assignment = await this._assignmentRepository.findById(assignmentId);
    if (!assignment || !assignment.assignmentId) {
      throw new AppError("Assignment not found", HttpStatusCode.NOT_FOUND);
    }

    const lesson = await this._lessonRepository.findById(assignment.lessonId);
    if (!lesson) {
      throw new AppError("Lesson not found", HttpStatusCode.NOT_FOUND);
    }

    const chapter = await this._chapterRepository.findById(lesson.chapterId);
    if (!chapter) {
      throw new AppError("Chapter not found", HttpStatusCode.NOT_FOUND);
    }

    const course = await this._courseRepository.findById(chapter.courseId);
    if (!course) {
      throw new AppError("Course not found", HttpStatusCode.NOT_FOUND);
    }

    const enrollment = await this._enrollmentRepository.findByUserAndCourse(
      userId,
      chapter.courseId,
    );
    if (!enrollment || enrollment.status !== EnrollmentStatus.ACTIVE) {
      throw new AppError(
        "You must be actively enrolled to start this assignment",
        HttpStatusCode.FORBIDDEN,
      );
    }

    const now = new Date();

    // Resume an active attempt if its individual timer has not expired.
    const activeAttempt = await this._submissionRepository.findActiveAttempt(
      assignmentId,
      userId,
    );
    if (activeAttempt) {
      const attemptExpired =
        activeAttempt.expiresAt !== undefined &&
        now.getTime() >= activeAttempt.expiresAt.getTime();

      if (!attemptExpired) {
        return activeAttempt;
      }

      if (!activeAttempt.submissionId) {
        throw new AppError(
          "Unable to identify the expired attempt",
          HttpStatusCode.INTERNAL_SERVER_ERROR,
        );
      }

      await this._submissionRepository.update(activeAttempt.submissionId, {
        ...activeAttempt,
        status: SubmissionStatus.EXPIRED,
        updatedAt: now,
      });
    }

    const previousAttempts =
      await this._submissionRepository.findByAssignmentAndUser(
        assignmentId,
        userId,
      );

    if (
      assignment.attemptsAllowed !== undefined &&
      previousAttempts.length >= assignment.attemptsAllowed
    ) {
      throw new AppError(
        "You have used all your allowed attempts",
        HttpStatusCode.FORBIDDEN,
      );
    }

    const attemptNumber =
      previousAttempts.reduce(
        (highest, attempt) => Math.max(highest, attempt.attemptNumber),
        0,
      ) + 1;

    // Only the configured individual time limit determines attempt expiry.
    const expiresAt =
      assignment.timeLimit !== undefined
        ? new Date(now.getTime() + assignment.timeLimit * 60 * 1000)
        : undefined;

    const attempt: AssignmentSubmission = {
      assignmentId,
      userId,
      answers: [],
      attemptNumber,
      score: 0,
      totalMarks: assignment.totalMarks,
      passingMarks: assignment.passingMarks,
      isPassed: false,
      status: SubmissionStatus.IN_PROGRESS,
      startedAt: now,
      expiresAt,
      createdAt: now,
      updatedAt: now,
    };

    try {
      return await this._submissionRepository.create(attempt);
    } catch (error: unknown) {
      const isDuplicateKeyError =
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === MONGO_DUPLICATE_KEY_CODE;

      if (!isDuplicateKeyError) {
        throw error;
      }

      const existingAttempt =
        await this._submissionRepository.findActiveAttempt(
          assignmentId,
          userId,
        );
      if (existingAttempt) {
        return existingAttempt;
      }

      throw error;
    }
  }
}