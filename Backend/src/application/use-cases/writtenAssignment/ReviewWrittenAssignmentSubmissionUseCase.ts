
import {
    WrittenAssignmentSubmission,
    WrittenAssignmentSubmissionStatus,
} from "../../../domain/entities/WrittenAssignmentSubmission";

import { EnrollmentStatus } from "../../../domain/entities/Enrollment";

import { IWrittenAssignmentRepository } from "../../../domain/repositories/courseRepositories/IWrittenAssignmentRepository";
import { IWrittenAssignmentSubmissionRepository } from "../../../domain/repositories/courseRepositories/IWrittenAssignmentSubmissionRepository";
import { ILessonRepository } from "../../../domain/repositories/courseRepositories/ILessonRepository";
import { IChapterRepository } from "../../../domain/repositories/courseRepositories/IChapterRepository";
import { ICourseRepository } from "../../../domain/repositories/courseRepositories/ICourseRepository";
import { IEnrollmentRepository } from "../../../domain/repositories/courseRepositories/IEnrollmentRepository";
import { ICourseProgressRepository } from "../../../domain/repositories/courseRepositories/ICourseProgressRepository";

import { ReviewWrittenAssignmentSubmissionDTO } from "../../dtos/writtenAssignment/ReviewWrittenAssignmentSubmissionDTO";
import { IReviewWrittenAssignmentSubmissionUseCase } from "../../interfaces/writtenAssignment/IReviewWrittenAssignmentSubmissionUseCase";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class ReviewWrittenAssignmentSubmissionUseCase
    implements IReviewWrittenAssignmentSubmissionUseCase {

    constructor(
        private readonly _submissionRepository: IWrittenAssignmentSubmissionRepository,
        private readonly _writtenAssignmentRepository: IWrittenAssignmentRepository,
        private readonly _lessonRepository: ILessonRepository,
        private readonly _chapterRepository: IChapterRepository,
        private readonly _courseRepository: ICourseRepository,
        private readonly _enrollmentRepository: IEnrollmentRepository,
        private readonly _progressRepository: ICourseProgressRepository,
    ) { }

    async execute(
        submissionId: string,
        teacherId: string,
        dto: ReviewWrittenAssignmentSubmissionDTO,
    ): Promise<WrittenAssignmentSubmission> {

        // 1. Find the student's submission.
        const submission =
            await this._submissionRepository.findById(submissionId);

        if (!submission) {
            throw new AppError(
                "Written assignment submission not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        if (!submission.submissionId) {
            throw new AppError(
                "Invalid written assignment submission",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        // 2. Validate the review decision.
        if (
            dto.decision !== WrittenAssignmentSubmissionStatus.APPROVED &&
            dto.decision !== WrittenAssignmentSubmissionStatus.NEEDS_REVISION
        ) {
            throw new AppError(
                "Invalid review decision",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        // 3. Find the written assignment.
        const assignment =
            await this._writtenAssignmentRepository.findById(
                submission.writtenAssignmentId,
            );

        if (!assignment) {
            throw new AppError(
                "Written assignment not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        // 4. Resolve the course ownership chain.
        const lesson = await this._lessonRepository.findById(
            assignment.lessonId,
        );

        if (!lesson) {
            throw new AppError(
                "Lesson not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        const chapter = await this._chapterRepository.findById(
            lesson.chapterId,
        );

        if (!chapter) {
            throw new AppError(
                "Chapter not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        const course = await this._courseRepository.findById(
            chapter.courseId,
        );

        if (!course) {
            throw new AppError(
                "Course not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        // 5. Only the course owner can review submissions.
        if (course.teacherId !== teacherId) {
            throw new AppError(
                "You are not authorized to review this submission",
                HttpStatusCode.FORBIDDEN,
            );
        }

        // 6. Handle retry of an already approved submission.
        // The original marks and feedback remain unchanged.
        // This path only repairs a potentially failed progress update.
        if (
            submission.status === WrittenAssignmentSubmissionStatus.APPROVED
        ) {
            if (dto.decision !== WrittenAssignmentSubmissionStatus.APPROVED) {
                throw new AppError(
                    "An approved submission cannot be changed",
                    HttpStatusCode.CONFLICT,
                );
            }

            if (assignment.isRequired !== false) {
                const enrollmentId = await this.getActiveEnrollmentId(
                    submission.userId,
                    chapter.courseId,
                );

                await this._progressRepository.recordWrittenAssignmentCompletion(
                    enrollmentId,
                    submission.userId,
                    chapter.courseId,
                    submission.writtenAssignmentId,
                    submission.submissionId,
                    submission.reviewedAt ?? new Date(),
                );
            }

            return submission;
        }

        // 7. Only submitted or revision-requested work can be reviewed.
        if (
            submission.status !== WrittenAssignmentSubmissionStatus.SUBMITTED &&
            submission.status !== WrittenAssignmentSubmissionStatus.NEEDS_REVISION
        ) {
            throw new AppError(
                "This submission cannot be reviewed in its current state",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        // 8. Validate marks.
        if (
            typeof dto.marksAwarded !== "number" ||
            !Number.isFinite(dto.marksAwarded) ||
            dto.marksAwarded < 0 ||
            dto.marksAwarded > assignment.maxMarks
        ) {
            throw new AppError(
                `Marks must be between 0 and ${assignment.maxMarks}`,
                HttpStatusCode.BAD_REQUEST,
            );
        }

        // 9. Validate feedback.
        if (
            typeof dto.teacherFeedback !== "string" ||
            dto.teacherFeedback.length > 2000
        ) {
            throw new AppError(
                "Teacher feedback cannot exceed 2000 characters",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const teacherFeedback = dto.teacherFeedback.trim();

        if (
            dto.decision === WrittenAssignmentSubmissionStatus.NEEDS_REVISION &&
            !teacherFeedback
        ) {
            throw new AppError(
                "Feedback is required when requesting a revision",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        // 10. Verify active enrollment before approving a required assignment.
        // This prevents approval from succeeding when progress cannot be recorded
        // because the learner no longer has an active enrollment.
        let enrollmentId: string | null = null;

        if (
            dto.decision === WrittenAssignmentSubmissionStatus.APPROVED &&
            assignment.isRequired !== false
        ) {
            enrollmentId = await this.getActiveEnrollmentId(
                submission.userId,
                chapter.courseId,
            );
        }

        // 11. Perform a concurrency-safe review update.
        const reviewedSubmission = await this._submissionRepository.review(
            submission.submissionId,
            submission.fileKey,
            {
                marksAwarded: dto.marksAwarded,
                teacherFeedback,
                status: dto.decision,
                reviewedAt: new Date(),
                gradedBy: teacherId,
            },
        );

        if (!reviewedSubmission) {
            throw new AppError(
                "The submission changed while you were reviewing it. Refresh and try again",
                HttpStatusCode.CONFLICT,
            );
        }

        // 12. Record course progress only after successful approval.
        if (
            dto.decision === WrittenAssignmentSubmissionStatus.APPROVED &&
            enrollmentId
        ) {
            await this._progressRepository.recordWrittenAssignmentCompletion(
                enrollmentId,
                submission.userId,
                chapter.courseId,
                submission.writtenAssignmentId,
                submission.submissionId,
                reviewedSubmission.reviewedAt ?? new Date(),
            );
        }

        return reviewedSubmission;
    }

    private async getActiveEnrollmentId(
        userId: string,
        courseId: string,
    ): Promise<string> {
        const enrollment = await this._enrollmentRepository.findByUserAndCourse(
            userId,
            courseId,
        );

        if (
            !enrollment ||
            enrollment.status !== EnrollmentStatus.ACTIVE ||
            !enrollment.enrollmentId
        ) {
            throw new AppError(
                "The learner must have an active enrollment to complete this assignment",
                HttpStatusCode.FORBIDDEN,
            );
        }

        return enrollment.enrollmentId;
    }
}
