
import { EnrollmentStatus } from "../../../domain/entities/Enrollment";
import { SubmissionStatus } from "../../../domain/entities/AssignmentSubmission";

import { IAssignmentRepository } from "../../../domain/repositories/courseRepositories/IAssingmentRepository";
import { IAssignmentSubmissionRepository } from "../../../domain/repositories/courseRepositories/IAssignmentSubmissionRepository";
import { ILessonRepository } from "../../../domain/repositories/courseRepositories/ILessonRepository";
import { IChapterRepository } from "../../../domain/repositories/courseRepositories/IChapterRepository";
import { ICourseRepository } from "../../../domain/repositories/courseRepositories/ICourseRepository";
import { IEnrollmentRepository } from "../../../domain/repositories/courseRepositories/IEnrollmentRepository";

import { AssignmentSubmissionResultDTO } from "../../dtos/assingment/AssignmentSubmissionResultDTO";
import { IGetAssignmentResultsUseCase } from "../../interfaces/assingment/IGetAssignmentResultsUseCase";
import { AssignmentSubmissionResultMapper } from "../../mappers/AssignmentSubmissionResultMapper";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetAssignmentResultsUseCase implements IGetAssignmentResultsUseCase {
  constructor(
    private readonly _assignmentRepository: IAssignmentRepository,
    private readonly _submissionRepository: IAssignmentSubmissionRepository,
    private readonly _lessonRepository: ILessonRepository,
    private readonly _chapterRepository: IChapterRepository,
    private readonly _courseRepository: ICourseRepository,
    private readonly _enrollmentRepository: IEnrollmentRepository,
  ) { }

  async execute(assignmentId: string, userId: string): Promise<AssignmentSubmissionResultDTO[]> {
    const objectIdPattern = /^[a-f\d]{24}$/i;

    if (!objectIdPattern.test(assignmentId) || !objectIdPattern.test(userId)) {
      throw new AppError("Invalid assignment ID or user ID", HttpStatusCode.BAD_REQUEST);
    }

    // 1. Verify assignment exists.
    const assignment = await this._assignmentRepository.findById(assignmentId);

    if (!assignment) {
      throw new AppError("Assignment not found", HttpStatusCode.NOT_FOUND);
    }

    // 2. Resolve the course containing the assignment.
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

    // 3. Verify active enrollment.
    const enrollment = await this._enrollmentRepository.findByUserAndCourse(
      userId,
      chapter.courseId,
    );

    if (!enrollment || enrollment.status !== EnrollmentStatus.ACTIVE) {
      throw new AppError(
        "You must be actively enrolled to view assignment results",
        HttpStatusCode.FORBIDDEN,
      );
    }

    // 4. Retrieve only this user's submissions.
    const submissions = await this._submissionRepository.findByAssignmentAndUser(
      assignmentId,
      userId,
    );

    // 5. Include only completed attempts.
    const completedSubmissions = submissions.filter(
      (submission) =>
        submission.status === SubmissionStatus.SUBMITTED ||
        submission.status === SubmissionStatus.GRADED,
    );

    // 6. Sort attempts chronologically.
    completedSubmissions.sort((a, b) => a.attemptNumber - b.attemptNumber);

    // 7. Convert domain entities into result DTOs.
    return completedSubmissions.map((submission) =>
      AssignmentSubmissionResultMapper.toDTO(submission),
    );
  }
}
