import { IStudentCourseAccessService } from "../../interfaces/course/IStudentCourseAccessService";

import { IChapterRepository } from "../../../domain/repositories/courseRepositories/IChapterRepository";
import { ILessonRepository } from "../../../domain/repositories/courseRepositories/ILessonRepository";
import { IWrittenAssignmentRepository } from "../../../domain/repositories/courseRepositories/IWrittenAssignmentRepository";

import { IGetStudentCourseWrittenAssignmentsUseCase } from "../../interfaces/writtenAssignment/IGetStudentCourseWrittenAssignmentsUseCase";

import { StudentCourseWrittenAssignmentsMapper } from "../../mappers/StudentCourseWrittenAssignmentsMapper";

import { StudentCourseWrittenAssignmentsDTO } from "../../dtos/writtenAssignment/StudentCourseWrittenAssignmentsDTO";

export class GetStudentCourseWrittenAssignmentsUseCase
    implements IGetStudentCourseWrittenAssignmentsUseCase {
    constructor(
        private readonly _studentCourseAccessService: IStudentCourseAccessService,
        private readonly _chapterRepository: IChapterRepository,
        private readonly _lessonRepository: ILessonRepository,
        private readonly _writtenAssignmentRepository: IWrittenAssignmentRepository,
    ) { }

    async execute(
        courseId: string,
        userId: string,
    ): Promise<StudentCourseWrittenAssignmentsDTO> {
        const course = await this._studentCourseAccessService.getEnrolledCourse(
            userId,
            courseId,
        );

        const chapters = await this._chapterRepository.findByCourseId(courseId);

        const lessonsByChapter = await Promise.all(
            chapters.map((chapter) =>
                chapter.chapterId
                    ? this._lessonRepository.findByChapterId(chapter.chapterId)
                    : Promise.resolve([]),
            ),
        );

        const lessons = lessonsByChapter.flat();

        const lessonIds = lessons
            .map((lesson) => lesson.lessonId)
            .filter((id): id is string => Boolean(id));

        const assignments = lessonIds.length
            ? await this._writtenAssignmentRepository.findByLessonIds(lessonIds)
            : [];

        return StudentCourseWrittenAssignmentsMapper.toDTO(
            course,
            chapters,
            lessons,
            assignments,
        );
    }
}