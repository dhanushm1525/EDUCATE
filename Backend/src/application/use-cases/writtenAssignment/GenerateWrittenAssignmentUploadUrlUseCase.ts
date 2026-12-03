
import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

import { WrittenAssignmentSubmissionStatus } from "../../../domain/entities/WrittenAssignmentSubmission";

import { IWrittenAssignmentRepository } from "../../../domain/repositories/courseRepositories/IWrittenAssignmentRepository";
import { IWrittenAssignmentSubmissionRepository } from "../../../domain/repositories/courseRepositories/IWrittenAssignmentSubmissionRepository";
import { ILessonRepository } from "../../../domain/repositories/courseRepositories/ILessonRepository";
import { IChapterRepository } from "../../../domain/repositories/courseRepositories/IChapterRepository";

import { IStudentCourseAccessService } from "../../interfaces/course/IStudentCourseAccessService";
import { IStorageService } from "../../interfaces/storage/IStorageService";

import { IWrittenAssignmentFileKeyPolicy } from "../../../domain/policies/WrittenAssignmentFileKeyPolicy";

import { GenerateWrittenAssignmentUploadUrlDTO } from "../../dtos/writtenAssignment/GenerateWrittenAssignmentUploadUrlDTO";
import { GenerateWrittenAssignmentUploadUrlResponseDTO } from "../../dtos/writtenAssignment/GenerateWrittenAssignmentUploadUrlResponseDTO";

import { IGenerateWrittenAssignmentUploadUrlUseCase } from "../../interfaces/writtenAssignment/IGenerateWrittenAssignmentUploadUrlUseCase";

export class GenerateWrittenAssignmentUploadUrlUseCase
    implements IGenerateWrittenAssignmentUploadUrlUseCase {

    private readonly _uploadUrlExpiry = 300;
    private readonly _resubmissionGracePeriod = 24 * 60 * 60 * 1000;

    constructor(
        private readonly _writtenAssignmentRepository: IWrittenAssignmentRepository,
        private readonly _submissionRepository: IWrittenAssignmentSubmissionRepository,
        private readonly _lessonRepository: ILessonRepository,
        private readonly _chapterRepository: IChapterRepository,
        private readonly _studentCourseAccessService: IStudentCourseAccessService,
        private readonly _storageService: IStorageService,
        private readonly _fileKeyPolicy: IWrittenAssignmentFileKeyPolicy,
    ) { }

    async execute(
        writtenAssignmentId: string,
        userId: string,
        dto: GenerateWrittenAssignmentUploadUrlDTO,
    ): Promise<GenerateWrittenAssignmentUploadUrlResponseDTO> {
        this.validateFile(dto);

        const assignment =
            await this._writtenAssignmentRepository.findById(writtenAssignmentId);

        if (!assignment) {
            throw new AppError(
                "Written assignment not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        if (!assignment.writtenAssignmentId) {
            throw new AppError(
                "Invalid written assignment",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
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

        // Verify active enrollment for students and teachers learning as students.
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

        // Initial submissions stop at the deadline.
        // Existing submissions can be replaced for another 24 hours.
        this.validateDeadline(
            assignment.dueDate,
            existingSubmission !== null,
        );

        const key = this._fileKeyPolicy.createKey(
            chapter.courseId,
            assignment.writtenAssignmentId,
            userId,
        );

        const uploadUrl = await this._storageService.generateUploadUrl(
            key,
            "application/pdf",
        );

        return {
            uploadUrl,
            fileKey: key,
            expiresIn: this._uploadUrlExpiry,
        };
    }

    private validateFile(dto: GenerateWrittenAssignmentUploadUrlDTO): void {
        if (dto.contentType !== "application/pdf") {
            throw new AppError(
                "Only PDF files are allowed",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (
            typeof dto.fileName !== "string" ||
            !dto.fileName.trim().toLowerCase().endsWith(".pdf")
        ) {
            throw new AppError(
                "Please provide a valid PDF filename",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    private validateDeadline(
        dueDate: Date | null | undefined,
        isResubmission: boolean,
    ): void {
        if (!dueDate) {
            return;
        }

        const deadline = dueDate.getTime();

        if (!Number.isFinite(deadline)) {
            throw new AppError(
                "Invalid assignment deadline",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        const now = Date.now();

        if (now <= deadline) {
            return;
        }

        if (!isResubmission) {
            throw new AppError(
                "The deadline has passed. Initial submissions are no longer accepted",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (now > deadline + this._resubmissionGracePeriod) {
            throw new AppError(
                "The 24-hour resubmission period has expired",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }
}
