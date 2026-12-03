import { IWrittenAssignmentSubmissionRepository } from "../../../domain/repositories/courseRepositories/IWrittenAssignmentSubmissionRepository";
import { IWrittenAssignmentRepository } from "../../../domain/repositories/courseRepositories/IWrittenAssignmentRepository";
import { ILessonRepository } from "../../../domain/repositories/courseRepositories/ILessonRepository";
import { IChapterRepository } from "../../../domain/repositories/courseRepositories/IChapterRepository";
import { ICourseRepository } from "../../../domain/repositories/courseRepositories/ICourseRepository";

import { IStorageService } from "../../interfaces/storage/IStorageService";

import { IGenerateTeacherWrittenAssignmentDownloadUrlUseCase } from "../../interfaces/writtenAssignment/IGenerateTeacherWrittenAssignmentDownloadUrlUseCase";

import { TeacherWrittenAssignmentDownloadUrlDTO } from "../../dtos/writtenAssignment/TeacherWrittenAssignmentDownloadUrlDTO";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GenerateTeacherWrittenAssignmentDownloadUrlUseCase
    implements IGenerateTeacherWrittenAssignmentDownloadUrlUseCase {

    private readonly _downloadUrlExpiry = 300;

    constructor(
        private readonly _submissionRepository: IWrittenAssignmentSubmissionRepository,
        private readonly _writtenAssignmentRepository: IWrittenAssignmentRepository,
        private readonly _lessonRepository: ILessonRepository,
        private readonly _chapterRepository: IChapterRepository,
        private readonly _courseRepository: ICourseRepository,
        private readonly _storageService: IStorageService,
    ) { }

    async execute(
        submissionId: string,
        teacherId: string,
    ): Promise<TeacherWrittenAssignmentDownloadUrlDTO> {

        const submission =
            await this._submissionRepository.findById(submissionId);

        if (!submission) {
            throw new AppError(
                "Written assignment submission not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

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

        if (course.teacherId !== teacherId) {
            throw new AppError(
                "You are not authorized to download this submission",
                HttpStatusCode.FORBIDDEN,
            );
        }

        if (!submission.fileKey) {
            throw new AppError(
                "Submission PDF file not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        const downloadUrl =
            await this._storageService.generateDownloadUrl(
                submission.fileKey,
            );

        return {
            downloadUrl,
            expiresIn: this._downloadUrlExpiry,
        };
    }
}