import { ICourseProgressRepository } from "../../../domain/repositories/courseRepositories/ICourseProgressRepository";

import { IEnrollmentRepository } from "../../../domain/repositories/courseRepositories/IEnrollmentRepository";

import { IChapterRepository } from "../../../domain/repositories/courseRepositories/IChapterRepository";

import { ILessonRepository } from "../../../domain/repositories/courseRepositories/ILessonRepository";

import { ICompleteLessonUseCase } from "../../interfaces/courseProgress/ICompleteLessonUseCase";

import { CertificateIssuanceService } from "../../services/CertificateIssuanceService";

import { CourseProgressHelper } from "./CourseProgressHelper";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class CompleteLessonUseCase
  implements ICompleteLessonUseCase {
  private static readonly VIDEO_COMPLETION_THRESHOLD = 90;

  private readonly _helper: CourseProgressHelper;

  constructor(
    private readonly _progressRepository:
      ICourseProgressRepository,

    enrollmentRepository:
      IEnrollmentRepository,

    chapterRepository:
      IChapterRepository,

    lessonRepository:
      ILessonRepository,

    private readonly _certificateIssuanceService: Pick<
      CertificateIssuanceService,
      "tryIssueIfEligible"
    >,
  ) {
    this._helper = new CourseProgressHelper(
      enrollmentRepository,

      chapterRepository,

      lessonRepository,
    );
  }

  // ============================================
  // COMPLETE LESSON
  // ============================================

  async execute(
    userId: string,
    courseId: string,
    lessonId: string,
  ): Promise<void> {
    const { enrollment, lesson } =
      await this._helper.validateLessonAccess(
        userId,

        courseId,

        lessonId,
      );

    if (!enrollment.enrollmentId) {
      throw new Error(
        "Enrollment ID is missing",
      );
    }

    const existing =
      await this._progressRepository.findByUserAndCourse(
        userId,

        courseId,
      );

    const alreadyCompleted =
      existing?.completedLessons.some(
        (item) =>
          item.lessonId === lessonId,
      ) ?? false;

    // ============================================
    // HANDLE ALREADY COMPLETED LESSON
    // ============================================

    if (alreadyCompleted) {
      await this._certificateIssuanceService.tryIssueIfEligible(
        userId,

        courseId,
      );

      return;
    }

    // ============================================
    // VALIDATE VIDEO COMPLETION
    // ============================================

    let watchPercentage: number | undefined;

    if (lesson.type === "video") {
      const savedVideoProgress =
        existing?.videoProgress.find(
          (item) =>
            item.lessonId === lessonId,
        );

      watchPercentage =
        savedVideoProgress?.watchPercentage ?? 0;

      if (
        !Number.isFinite(watchPercentage) ||
        watchPercentage <
          CompleteLessonUseCase.VIDEO_COMPLETION_THRESHOLD ||
        watchPercentage > 100
      ) {
        throw new AppError(
          "Watch at least 90% of the video to complete this lesson",
          HttpStatusCode.BAD_REQUEST,
        );
      }
    }

    const now = new Date();

    const completedLesson = {
      lessonId,

      completedAt: now,

      ...(watchPercentage !== undefined
        ? { watchPercentage }
        : {}),
    };

    // ============================================
    // UPDATE EXISTING COURSE PROGRESS
    // ============================================

    if (existing?.progressId) {
      const updatedProgress =
        await this._progressRepository.update(
          existing.progressId,
          {
            completedLessons: [
              ...existing.completedLessons,

              completedLesson,
            ],

            lastAccessedLessonId:
              lessonId,
          },
        );

      if (!updatedProgress) {
        throw new Error(
          "Failed to update lesson completion",
        );
      }
    } else {
      // ============================================
      // CREATE COURSE PROGRESS
      // ============================================

      await this._progressRepository.create({
        enrollmentId:
          enrollment.enrollmentId,

        userId,

        courseId,

        completedLessons: [
          completedLesson,
        ],

        completedAssignments: [],

        completedWrittenAssignments: [],

        videoProgress: [],

        lastAccessedLessonId:
          lessonId,

        createdAt:
          now,

        updatedAt:
          now,
      });
    }

    // ============================================
    // CHECK CERTIFICATE ELIGIBILITY
    // ============================================

    await this._certificateIssuanceService.tryIssueIfEligible(
      userId,

      courseId,
    );
  }
}