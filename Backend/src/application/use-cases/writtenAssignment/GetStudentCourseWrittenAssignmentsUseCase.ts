
import { IStudentCourseAccessService } from "../../interfaces/course/IStudentCourseAccessService";

import { IChapterRepository } from "../../../domain/repositories/courseRepositories/IChapterRepository";
import { ILessonRepository } from "../../../domain/repositories/courseRepositories/ILessonRepository";
import { IWrittenAssignmentRepository } from "../../../domain/repositories/courseRepositories/IWrittenAssignmentRepository";
import { IWrittenAssignmentSubmissionRepository } from "../../../domain/repositories/courseRepositories/IWrittenAssignmentSubmissionRepository";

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
        private readonly _writtenAssignmentSubmissionRepository: IWrittenAssignmentSubmissionRepository,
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

        const submissions = await Promise.all(
            assignments.map((assignment) =>
                assignment.writtenAssignmentId
                    ? this._writtenAssignmentSubmissionRepository.findByAssignmentAndUser(
                        assignment.writtenAssignmentId,
                        userId,
                    )
                    : Promise.resolve(null),
            ),
        );

        const submissionsByAssignmentId = new Map(
            assignments
                .map((assignment, index) => ({
                    assignmentId: assignment.writtenAssignmentId,
                    submission: submissions[index],
                }))
                .filter(
                    (item): item is {
                        assignmentId: string;
                        submission: NonNullable<typeof item.submission>;
                    } => Boolean(item.assignmentId && item.submission),
                )
                .map((item) => [item.assignmentId, item.submission]),
        );

        return StudentCourseWrittenAssignmentsMapper.toDTO(
            course,
            chapters,
            lessons,
            assignments,
            submissionsByAssignmentId,
        );
    }
}
