
import {
    WrittenAssignmentSubmission,
    WrittenAssignmentSubmissionStatus,
} from "../../../domain/entities/WrittenAssignmentSubmission";

import { IWrittenAssignmentRepository } from "../../../domain/repositories/courseRepositories/IWrittenAssignmentRepository";
import { ILessonRepository } from "../../../domain/repositories/courseRepositories/ILessonRepository";
import { IChapterRepository } from "../../../domain/repositories/courseRepositories/IChapterRepository";
import { IWrittenAssignmentSubmissionRepository } from "../../../domain/repositories/courseRepositories/IWrittenAssignmentSubmissionRepository";

import { IStudentCourseAccessService } from "../../interfaces/course/IStudentCourseAccessService";
import { IStorageService } from "../../interfaces/storage/IStorageService";
import { IWrittenAssignmentFileKeyPolicy } from "../../../domain/policies/WrittenAssignmentFileKeyPolicy";

import { ConfirmWrittenAssignmentSubmissionDTO } from "../../dtos/writtenAssignment/ConfirmWrittenAssignmentSubmissionDTO";
import { IConfirmWrittenAssignmentSubmissionUseCase } from "../../interfaces/writtenAssignment/IConfirmWrittenAssignmentSubmissionUseCase";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

import { logger } from "../../../infrastructure/services/logger";

export class ConfirmWrittenAssignmentSubmissionUseCase
    implements IConfirmWrittenAssignmentSubmissionUseCase {

    private readonly _maxFileSize = 10 * 1024 * 1024;
    private readonly _resubmissionGracePeriod = 24 * 60 * 60 * 1000;

    constructor(
        private readonly _writtenAssignmentRepository: IWrittenAssignmentRepository,
        private readonly _lessonRepository: ILessonRepository,
        private readonly _chapterRepository: IChapterRepository,
        private readonly _submissionRepository: IWrittenAssignmentSubmissionRepository,
        private readonly _studentCourseAccessService: IStudentCourseAccessService,
        private readonly _storageService: IStorageService,
        private readonly _fileKeyPolicy: IWrittenAssignmentFileKeyPolicy,
    ) { }

    async execute(
        writtenAssignmentId: string,
        userId: string,
        dto: ConfirmWrittenAssignmentSubmissionDTO,
    ): Promise<WrittenAssignmentSubmission> {

        const assignment =
            await this._writtenAssignmentRepository.findById(writtenAssignmentId);

        if (!assignment || !assignment.writtenAssignmentId) {
            throw new AppError(
                "Written assignment not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        const lesson = await this._lessonRepository.findById(assignment.lessonId);

        if (!lesson) {
            throw new AppError("Lesson not found", HttpStatusCode.NOT_FOUND);
        }

        const chapter = await this._chapterRepository.findById(lesson.chapterId);

        if (!chapter) {
            throw new AppError("Chapter not found", HttpStatusCode.NOT_FOUND);
        }

        await this._studentCourseAccessService.getEnrolledCourse(
            userId,
            chapter.courseId,
        );

        const existingSubmission =
            await this._submissionRepository.findByAssignmentAndUser(
                assignment.writtenAssignmentId,
                userId,
            );

        if (
            existingSubmission?.status ===
            WrittenAssignmentSubmissionStatus.APPROVED
        ) {
            throw new AppError(
                "This written assignment has already been approved",
                HttpStatusCode.CONFLICT,
            );
        }

        this.validateDeadline(
            assignment.dueDate,
            existingSubmission !== null,
        );

        if (
            !this._fileKeyPolicy.isOwnedByStudent(
                dto.fileKey,
                chapter.courseId,
                assignment.writtenAssignmentId,
                userId,
            )
        ) {
            throw new AppError(
                "Invalid submission file",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            existingSubmission &&
            existingSubmission.fileKey === dto.fileKey
        ) {
            throw new AppError(
                "This PDF has already been submitted",
                HttpStatusCode.CONFLICT,
            );
        }

        const metadata = await this._storageService.getFileMetadata(dto.fileKey);

        if (!metadata) {
            throw new AppError(
                "Uploaded PDF was not found",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            metadata.contentType !== "application/pdf" ||
            !metadata.contentLength ||
            metadata.contentLength <= 0 ||
            metadata.contentLength > this._maxFileSize
        ) {
            throw new AppError(
                "Invalid PDF file or file size. Maximum allowed size is 10 MB",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const now = new Date();

        if (!existingSubmission) {
            const submission: WrittenAssignmentSubmission = {
                writtenAssignmentId: assignment.writtenAssignmentId,
                userId,
                fileKey: dto.fileKey,
                status: WrittenAssignmentSubmissionStatus.SUBMITTED,
                submittedAt: now,
                createdAt: now,
                updatedAt: now,
            };

            try {
                return await this._submissionRepository.create(submission);
            } catch (error) {
                await this.deleteUploadedFileSafely(dto.fileKey);
                throw error;
            }
        }

        if (!existingSubmission.submissionId) {
            throw new AppError(
                "Invalid existing submission",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        const updatedSubmission = await this._submissionRepository.resubmit(
            existingSubmission.submissionId,
            dto.fileKey,
            now,
        );

        if (!updatedSubmission) {
            await this.deleteUploadedFileSafely(dto.fileKey);

            throw new AppError(
                "Submission could not be replaced. Please try again",
                HttpStatusCode.CONFLICT,
            );
        }

        // MongoDB now references the new PDF.
        // Old-file cleanup must not turn a successful replacement into an API failure.
        await this.deletePreviousFileSafely(existingSubmission.fileKey);

        return updatedSubmission;
    }

    private validateDeadline(
        dueDate: Date | null | undefined,
        isResubmission: boolean,
    ): void {
        if (!dueDate) {
            return;
        }

        const now = Date.now();
        const deadline = dueDate.getTime();

        if (!Number.isFinite(deadline)) {
            throw new AppError(
                "Invalid assignment deadline",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        if (now <= deadline) {
            return;
        }

        if (!isResubmission) {
            throw new AppError(
                "The deadline has passed. Initial submissions are no longer accepted",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const graceDeadline = deadline + this._resubmissionGracePeriod;

        if (now > graceDeadline) {
            throw new AppError(
                "The 24-hour resubmission period has expired",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    private async deleteUploadedFileSafely(fileKey: string): Promise<void> {
        try {
            await this._storageService.deleteFile(fileKey);
        } catch (error) {
            logger.error("Failed to clean up an unreferenced written assignment PDF", {
                fileKey,
                errorMessage: error instanceof Error
                    ? error.message
                    : String(error),
            });
        }
    }

    private async deletePreviousFileSafely(fileKey: string): Promise<void> {
        try {
            await this._storageService.deleteFile(fileKey);
        } catch (error) {
            logger.error("Written assignment PDF replacement succeeded, but old PDF cleanup failed", {
                fileKey,
                errorMessage: error instanceof Error
                    ? error.message
                    : String(error),
            });
        }
    }
}
