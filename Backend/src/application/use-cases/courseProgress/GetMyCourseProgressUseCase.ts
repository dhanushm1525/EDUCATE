import { ICourseProgressRepository } from "../../../domain/repositories/courseRepositories/ICourseProgressRepository";
import { IEnrollmentRepository } from "../../../domain/repositories/courseRepositories/IEnrollmentRepository";
import { ICourseRepository } from "../../../domain/repositories/courseRepositories/ICourseRepository";
import { IChapterRepository } from "../../../domain/repositories/courseRepositories/IChapterRepository";
import { ILessonRepository } from "../../../domain/repositories/courseRepositories/ILessonRepository";
import { IAssignmentRepository } from "../../../domain/repositories/courseRepositories/IAssingmentRepository";
import { IWrittenAssignmentRepository } from "../../../domain/repositories/courseRepositories/IWrittenAssignmentRepository";
import { IAssignmentSubmissionRepository } from "../../../domain/repositories/courseRepositories/IAssignmentSubmissionRepository";

import { IGetMyCourseProgressUseCase } from "../../interfaces/courseProgress/IGetMyCourseProgressUseCase";

import { CourseProgressDTO } from "../../dtos/courseProgress/CourseProgressDTO";

import { EnrollmentStatus } from "../../../domain/entities/Enrollment";

import { SubmissionStatus } from "../../../domain/entities/AssignmentSubmission";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

export class GetMyCourseProgressUseCase implements IGetMyCourseProgressUseCase {
  constructor(
    private readonly _progressRepository: ICourseProgressRepository,
    private readonly _enrollmentRepository: IEnrollmentRepository,
    private readonly _courseRepository: ICourseRepository,
    private readonly _chapterRepository: IChapterRepository,
    private readonly _lessonRepository: ILessonRepository,
    private readonly _assignmentRepository: IAssignmentRepository,
    private readonly _writtenAssignmentRepository: IWrittenAssignmentRepository,
    private readonly _assignmentSubmissionRepository: IAssignmentSubmissionRepository,
  ) { }

  // ============================================
  // GET ALL ENROLLED COURSE PROGRESS
  // ============================================

  async execute(userId: string): Promise<CourseProgressDTO[]> {
    if (!OBJECT_ID_PATTERN.test(userId)) {
      throw new AppError("Invalid user ID", HttpStatusCode.BAD_REQUEST);
    }

    const enrollments =
      await this._enrollmentRepository.findByUserId(userId);

    const activeEnrollments = enrollments.filter(
      (item) => item.status === EnrollmentStatus.ACTIVE,
    );

    if (activeEnrollments.length === 0) {
      return [];
    }

    // Fetch passed assignments once instead of
    // fetching them separately for every course.

    const passedAssignmentIds =
      await this.getPassedAssignmentIds(userId);

    const results = await Promise.all(
      activeEnrollments.map(
        async (enrollment): Promise<CourseProgressDTO | null> => {
          if (!enrollment.enrollmentId) {
            return null;
          }

          return this.calculateProgress(
            userId,
            enrollment.courseId,
            enrollment.enrollmentId,
            passedAssignmentIds,
          );
        },
      ),
    );

    return results.filter(
      (item): item is CourseProgressDTO => item !== null,
    );
  }

  // ============================================
  // GET PROGRESS FOR A SPECIFIC COURSE
  // ============================================

  async getForCourse(
    userId: string,
    courseId: string,
  ): Promise<CourseProgressDTO | null> {
    if (
      !OBJECT_ID_PATTERN.test(userId) ||
      !OBJECT_ID_PATTERN.test(courseId)
    ) {
      throw new AppError(
        "Invalid user or course ID",
        HttpStatusCode.BAD_REQUEST,
      );
    }

    const enrollment =
      await this._enrollmentRepository.findByUserAndCourse(
        userId,
        courseId,
      );

    if (
      !enrollment ||
      enrollment.status !== EnrollmentStatus.ACTIVE ||
      !enrollment.enrollmentId
    ) {
      return null;
    }

    const passedAssignmentIds =
      await this.getPassedAssignmentIds(userId);

    return this.calculateProgress(
      userId,
      courseId,
      enrollment.enrollmentId,
      passedAssignmentIds,
    );
  }

  // ============================================
  // GET SUCCESSFULLY PASSED ASSIGNMENTS
  // ============================================

  private async getPassedAssignmentIds(
    userId: string,
  ): Promise<Set<string>> {
    const submissions =
      await this._assignmentSubmissionRepository.findByUserId(
        userId,
      );

    return new Set(
      submissions
        .filter(
          (submission) =>
            submission.isPassed === true &&
            submission.submittedAt != null &&
            submission.status !== SubmissionStatus.EXPIRED,
        )
        .map((submission) => submission.assignmentId),
    );
  }

  // ============================================
  // SHARED COURSE PROGRESS CALCULATION
  // ============================================

  private async calculateProgress(
    userId: string,
    courseId: string,
    enrollmentId: string,
    passedAssignmentIds: ReadonlySet<string>,
  ): Promise<CourseProgressDTO | null> {
    // ============================================
    // FIND COURSE
    // ============================================

    const course =
      await this._courseRepository.findById(courseId);

    if (!course) {
      return null;
    }

    // ============================================
    // FIND COURSE CHAPTERS AND LESSONS
    // ============================================

    const chapters =
      await this._chapterRepository.findByCourseId(courseId);

    const lessonsByChapter = await Promise.all(
      chapters.map((chapter) => {
        if (!chapter.chapterId) {
          return Promise.resolve([]);
        }

        return this._lessonRepository.findByChapterId(
          chapter.chapterId,
        );
      }),
    );

    const lessons = lessonsByChapter.flat();

    const lessonIds = lessons
      .map((lesson) => lesson.lessonId)
      .filter((id): id is string => Boolean(id));

    // ============================================
    // GET PROGRESS AND ASSIGNMENTS
    // ============================================

    const [
      progress,
      assignments,
      writtenAssignments,
    ] = await Promise.all([
      this._progressRepository.findByUserAndCourse(
        userId,
        courseId,
      ),

      this._assignmentRepository.findByLessonIds(
        lessonIds,
      ),

      this._writtenAssignmentRepository.findByLessonIds(
        lessonIds,
      ),
    ]);

    // ============================================
    // LESSON PROGRESS
    // ============================================

    const validLessonIds = new Set(lessonIds);

    const completedLessons =
      (progress?.completedLessons ?? []).filter(
        (item) => validLessonIds.has(item.lessonId),
      );

    const completedLessonIds = [
      ...new Set(
        completedLessons.map((item) => item.lessonId),
      ),
    ];

    const totalLessons = lessonIds.length;

    const completedLessonCount =
      completedLessonIds.length;

    // ============================================
    // MCQ ASSIGNMENT PROGRESS
    // ============================================

    // Older assignments without isRequired
    // are treated as required.

    const requiredAssignments = assignments.filter(
      (assignment) => assignment.isRequired !== false,
    );

    const requiredAssignmentIds = new Set(
      requiredAssignments
        .map((assignment) => assignment.assignmentId)
        .filter((id): id is string => Boolean(id)),
    );

    // The actual submission result is the
    // source of truth for MCQ completion.
    //
    // This also handles historical progress records
    // containing failed assignment submissions.

    const completedAssignmentIds = [
      ...requiredAssignmentIds,
    ].filter(
      (assignmentId) =>
        passedAssignmentIds.has(assignmentId),
    );

    const totalRequiredAssignments =
      requiredAssignments.length;

    const completedRequiredAssignments =
      completedAssignmentIds.length;

    // ============================================
    // WRITTEN ASSIGNMENT PROGRESS
    // ============================================

    const requiredWrittenAssignments =
      writtenAssignments.filter(
        (assignment) =>
          assignment.isRequired !== false,
      );

    const requiredWrittenAssignmentIds = new Set(
      requiredWrittenAssignments
        .map(
          (assignment) =>
            assignment.writtenAssignmentId,
        )
        .filter((id): id is string => Boolean(id)),
    );

    const completedWrittenAssignmentIds = [
      ...new Set(
        (progress?.completedWrittenAssignments ?? [])
          .filter((item) =>
            requiredWrittenAssignmentIds.has(
              item.writtenAssignmentId,
            ),
          )
          .map(
            (item) => item.writtenAssignmentId,
          ),
      ),
    ];

    const totalRequiredWrittenAssignments =
      requiredWrittenAssignments.length;

    const completedRequiredWrittenAssignments =
      completedWrittenAssignmentIds.length;

    // ============================================
    // OVERALL COURSE PROGRESS
    // ============================================

    const remainingLessons = Math.max(
      totalLessons - completedLessonCount,
      0,
    );

    const remainingRequiredAssignments = Math.max(
      totalRequiredAssignments -
      completedRequiredAssignments,
      0,
    );

    const remainingRequiredWrittenAssignments = Math.max(
      totalRequiredWrittenAssignments -
      completedRequiredWrittenAssignments,
      0,
    );

    const totalItems =
      totalLessons +
      totalRequiredAssignments +
      totalRequiredWrittenAssignments;

    const completedItems =
      completedLessonCount +
      completedRequiredAssignments +
      completedRequiredWrittenAssignments;

    const isCompleted =
      totalItems > 0 &&
      completedItems === totalItems;

    const progressPercentage =
      totalItems > 0
        ? Math.round(
          (completedItems / totalItems) * 100,
        )
        : 0;

    // ============================================
    // RETURN COURSE PROGRESS
    // ============================================

    return {
      enrollmentId,
      courseId,
      courseTitle: course.title,

      totalLessons,

      completedLessons:
        completedLessonCount,

      remainingLessons,

      totalRequiredAssignments,

      completedRequiredAssignments,

      remainingRequiredAssignments,

      totalRequiredWrittenAssignments,

      completedRequiredWrittenAssignments,

      remainingRequiredWrittenAssignments,

      progressPercentage,

      ...(progress?.lastAccessedLessonId
        ? {
          lastAccessedLessonId:
            progress.lastAccessedLessonId,
        }
        : {}),

      isCompleted,

      ...(isCompleted && progress?.completedAt
        ? {
          completedAt:
            progress.completedAt,
        }
        : {}),

      completedLessonIds,

      completedAssignmentIds,

      completedWrittenAssignmentIds,
    };
  }
}