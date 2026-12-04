import {
    WrittenAssignmentSubmissionStatus,
} from "../../../domain/entities/WrittenAssignmentSubmission";

import { ICourseRepository } from "../../../domain/repositories/courseRepositories/ICourseRepository";
import { IChapterRepository } from "../../../domain/repositories/courseRepositories/IChapterRepository";
import { ILessonRepository } from "../../../domain/repositories/courseRepositories/ILessonRepository";
import { IWrittenAssignmentRepository } from "../../../domain/repositories/courseRepositories/IWrittenAssignmentRepository";
import { IWrittenAssignmentSubmissionRepository } from "../../../domain/repositories/courseRepositories/IWrittenAssignmentSubmissionRepository";

import {
    IGetTeacherWrittenAssignmentsUseCase,
    TeacherWrittenAssignmentListItem,
} from "../../interfaces/writtenAssignment/IGetTeacherWrittenAssignmentsUseCase";


export class GetTeacherWrittenAssignmentsUseCase
    implements IGetTeacherWrittenAssignmentsUseCase {

    constructor(
        private readonly _courseRepository: ICourseRepository,
        private readonly _chapterRepository: IChapterRepository,
        private readonly _lessonRepository: ILessonRepository,
        private readonly _writtenAssignmentRepository: IWrittenAssignmentRepository,
        private readonly _submissionRepository: IWrittenAssignmentSubmissionRepository,
    ) { }

    async execute(
        teacherId: string,
    ): Promise<TeacherWrittenAssignmentListItem[]> {

        const courses = await this._courseRepository.findByTeacherId(teacherId);

        const results: TeacherWrittenAssignmentListItem[] = [];

        for (const course of courses) {
            if (!course.courseId) {
                continue;
            }

            const chapters = await this._chapterRepository.findByCourseId(
                course.courseId,
            );

            for (const chapter of chapters) {
                if (!chapter.chapterId) {
                    continue;
                }

                const lessons = await this._lessonRepository.findByChapterId(
                    chapter.chapterId,
                );

                const lessonIds = lessons
                    .map((lesson) => lesson.lessonId)
                    .filter((id): id is string => Boolean(id));

                const assignments =
                    await this._writtenAssignmentRepository.findByLessonIds(
                        lessonIds,
                    );

                for (const assignment of assignments) {
                    if (!assignment.writtenAssignmentId) {
                        continue;
                    }

                    const lesson = lessons.find(
                        (item) => item.lessonId === assignment.lessonId,
                    );

                    if (!lesson?.lessonId) {
                        continue;
                    }

                    const submissions =
                        await this._submissionRepository.findByAssignmentId(
                            assignment.writtenAssignmentId,
                        );

                    results.push({
                        assignment,
                        courseId: course.courseId,
                        courseTitle: course.title,
                        chapterId: chapter.chapterId,
                        chapterTitle: chapter.title,
                        lessonId: lesson.lessonId,
                        lessonTitle: lesson.title,
                        totalSubmissions: submissions.length,
                        pendingSubmissions: submissions.filter(
                            (submission) =>
                                submission.status ===
                                WrittenAssignmentSubmissionStatus.SUBMITTED,
                        ).length,
                        revisionSubmissions: submissions.filter(
                            (submission) =>
                                submission.status ===
                                WrittenAssignmentSubmissionStatus.NEEDS_REVISION,
                        ).length,
                        approvedSubmissions: submissions.filter(
                            (submission) =>
                                submission.status ===
                                WrittenAssignmentSubmissionStatus.APPROVED,
                        ).length,
                    });
                }
            }
        }

        return results;
    }
}