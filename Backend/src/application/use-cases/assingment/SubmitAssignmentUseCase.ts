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
import { ICourseProgressRepository } from "../../../domain/repositories/courseRepositories/ICourseProgressRepository";
import { SubmitAssignmentDTO } from "../../dtos/assingment/SubmitAssignmentDTO";
import { ISubmitAssignmentUseCase } from "../../interfaces/assingment/ISubmitAssignmentUseCase";
import { CertificateIssuanceService } from "../../services/CertificateIssuanceService";
import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

export class SubmitAssignmentUseCase implements ISubmitAssignmentUseCase {
  constructor(
    private readonly _assignmentRepository: IAssignmentRepository,
    private readonly _lessonRepository: ILessonRepository,
    private readonly _chapterRepository: IChapterRepository,
    private readonly _courseRepository: ICourseRepository,
    private readonly _enrollmentRepository: IEnrollmentRepository,
    private readonly _submissionRepository: IAssignmentSubmissionRepository,
    private readonly _progressRepository: ICourseProgressRepository,
    private readonly _certificateIssuanceService: Pick<
      CertificateIssuanceService,
      "tryIssueIfEligible"
    >,
  ) {}

  async execute(dto: SubmitAssignmentDTO): Promise<AssignmentSubmission> {
    const { assignmentId, userId, answers } = dto;

    if (
      !OBJECT_ID_PATTERN.test(assignmentId) ||
      !OBJECT_ID_PATTERN.test(userId)
    ) {
      throw new AppError(
        "Invalid assignment ID or user ID",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    if (!Array.isArray(answers) || answers.length === 0) {
      throw new AppError(
        "At least one answer is required",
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
        "You must be actively enrolled to submit this assignment",
        HttpStatusCode.FORBIDDEN,
      );
    }

    const activeAttempt = await this._submissionRepository.findActiveAttempt(
      assignmentId,
      userId,
    );
    if (!activeAttempt || !activeAttempt.submissionId) {
      throw new AppError(
        "No active assignment attempt found. Start an attempt first.",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    const now = new Date();
    const isAttemptExpired =
      activeAttempt.expiresAt !== undefined &&
      now.getTime() >= activeAttempt.expiresAt.getTime();

    if (isAttemptExpired) {
      await this._submissionRepository.update(activeAttempt.submissionId, {
        ...activeAttempt,
        status: SubmissionStatus.EXPIRED,
        updatedAt: now,
      });

      throw new AppError(
        "Your assignment attempt has expired",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    const questionMap = new Map(
      assignment.questions.map((question) => [question.questionId, question]),
    );
    const submittedQuestionIds = new Set<string>();
    const normalizedAnswers: { questionId: string; selectedAnswer: string }[] = [];

    for (const answer of answers) {
      if (
        !answer.questionId ||
        typeof answer.selectedAnswer !== "string" ||
        !answer.selectedAnswer.trim()
      ) {
        throw new AppError("Invalid answer data", HttpStatusCode.BAD_REQUEST);
      }

      if (submittedQuestionIds.has(answer.questionId)) {
        throw new AppError(
          "Duplicate question answers are not allowed",
          HttpStatusCode.BAD_REQUEST,
        );
      }

      const question = questionMap.get(answer.questionId);
      if (!question) {
        throw new AppError(
          "An invalid question was submitted",
          HttpStatusCode.BAD_REQUEST,
        );
      }

      const selectedAnswer = answer.selectedAnswer.trim();
      if (!question.options.includes(selectedAnswer)) {
        throw new AppError(
          "An invalid option was selected",
          HttpStatusCode.BAD_REQUEST,
        );
      }

      submittedQuestionIds.add(answer.questionId);
      normalizedAnswers.push({
        questionId: answer.questionId,
        selectedAnswer,
      });
    }

    if (submittedQuestionIds.size !== assignment.questions.length) {
      throw new AppError(
        "Please answer all assignment questions",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    const answerByQuestionId = new Map(
      normalizedAnswers.map((answer) => [
        answer.questionId,
        answer.selectedAnswer,
      ]),
    );

    // Calculate score server-side from authoritative question definitions.
    let score = 0;
    for (const question of assignment.questions) {
      const selectedAnswer = answerByQuestionId.get(question.questionId);
      if (selectedAnswer === question.correctAnswer) {
        score += question.marks;
      }
    }

    const updatedSubmission: AssignmentSubmission = {
      ...activeAttempt,
      answers: normalizedAnswers,
      score,
      totalMarks: assignment.totalMarks,
      passingMarks: assignment.passingMarks,
      isPassed: score >= assignment.passingMarks,
      status: SubmissionStatus.SUBMITTED,
      submittedAt: now,
      updatedAt: now,
    };

    const savedSubmission = await this._submissionRepository.update(
      activeAttempt.submissionId,
      updatedSubmission,
    );

    if (!savedSubmission) {
      throw new AppError(
        "Unable to submit assignment",
        HttpStatusCode.INTERNAL_SERVER_ERROR,
      );
    }

    if ((assignment.isRequired ?? true) && savedSubmission.isPassed) {
      if (!enrollment.enrollmentId) {
        throw new AppError(
          "Enrollment ID is missing",
          HttpStatusCode.INTERNAL_SERVER_ERROR,
        );
      }

      if (!savedSubmission.submissionId) {
        throw new AppError(
          "Submission ID is missing",
          HttpStatusCode.INTERNAL_SERVER_ERROR,
        );
      }

      const existingProgress =
        await this._progressRepository.findByUserAndCourse(
          userId,
          chapter.courseId,
        );

      const completedAssignmentEntry = {
        assignmentId,
        submissionId: savedSubmission.submissionId,
        completedAt: now,
      };

      if (existingProgress?.progressId) {
        const alreadyCompleted = existingProgress.completedAssignments.some(
          (item) => item.assignmentId === assignmentId,
        );

        if (!alreadyCompleted) {
          await this._progressRepository.update(existingProgress.progressId, {
            completedAssignments: [
              ...existingProgress.completedAssignments,
              completedAssignmentEntry,
            ],
            updatedAt: now,
          });
        }
      } else {
        await this._progressRepository.create({
          enrollmentId: enrollment.enrollmentId,
          userId,
          courseId: chapter.courseId,
          completedLessons: [],
          completedAssignments: [completedAssignmentEntry],
          completedWrittenAssignments: [],
          videoProgress: [],
          createdAt: now,
          updatedAt: now,
        });
      }

      await this._certificateIssuanceService.tryIssueIfEligible(
        userId,
        chapter.courseId,
      );
    }

    return savedSubmission;
  }
}