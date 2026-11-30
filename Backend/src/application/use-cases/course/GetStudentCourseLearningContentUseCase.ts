import { IChapterRepository } from "../../../domain/repositories/courseRepositories/IChapterRepository";
import { ILessonRepository } from "../../../domain/repositories/courseRepositories/ILessonRepository";
import { IStorageService } from "../../interfaces/storage/IStorageService";

import { IStudentCourseAccessService } from "../../interfaces/course/IStudentCourseAccessService";
import { IGetStudentCourseLearningContentUseCase } from "../../interfaces/course/IGetStudentCourseLearningContentUseCase";

import { CourseLearningContentDTO } from "../../dtos/courses/CourseLearningContentDTO";
import { CourseLearningContentMapper } from "../../mappers/CourseLearningContentMapper";

export class GetStudentCourseLearningContentUseCase
    implements IGetStudentCourseLearningContentUseCase {
    constructor(
        private readonly _studentCourseAccessService: IStudentCourseAccessService,
        private readonly _chapterRepository: IChapterRepository,
        private readonly _lessonRepository: ILessonRepository,
        private readonly _storageService: IStorageService,
    ) { }

    async execute(courseId: string, userId: string): Promise<CourseLearningContentDTO> {
        await this._studentCourseAccessService.getEnrolledCourse(userId, courseId);

        const chapters = await this._chapterRepository.findByCourseId(courseId);

        const chapterPreviews = await Promise.all(
            chapters.map(async (chapter) => {
                const lessons = await this._lessonRepository.findByChapterId(chapter.chapterId!);

                const lessonPreviews = await Promise.all(
                    lessons.map(async (lesson) => {
                        let thumbnailUrl: string | undefined;

                        if (lesson.thumbnailKey) {
                            thumbnailUrl = await this._storageService.generateDownloadUrl(
                                lesson.thumbnailKey,
                            );
                        }

                        return CourseLearningContentMapper.toLessonPreviewDTO(
                            lesson,
                            thumbnailUrl,
                        );
                    }),
                );

                return CourseLearningContentMapper.toChapterPreviewDTO(
                    chapter,
                    lessonPreviews,
                );
            }),
        );

        return CourseLearningContentMapper.toDTO(chapterPreviews);
    }
}