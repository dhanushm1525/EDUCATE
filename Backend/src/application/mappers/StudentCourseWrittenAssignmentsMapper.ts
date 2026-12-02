import { Course } from "../../domain/entities/Course";
import { Chapter } from "../../domain/entities/Chapter";
import { Lesson } from "../../domain/entities/Lesson";
import { WrittenAssignment } from "../../domain/entities/WrittenAssignment";

import {
    StudentCourseWrittenAssignmentsDTO,
    StudentChapterWrittenAssignmentsDTO,
    StudentLessonWrittenAssignmentsDTO,
    StudentWrittenAssignmentDTO,
} from "../dtos/writtenAssignment/StudentCourseWrittenAssignmentsDTO";

export class StudentCourseWrittenAssignmentsMapper {
    static toDTO(
        course: Course,
        chapters: Chapter[],
        lessons: Lesson[],
        assignments: WrittenAssignment[],
    ): StudentCourseWrittenAssignmentsDTO {
        if (!course.courseId) {
            throw new Error("Course ID is missing");
        }

        const chapterDTOs: StudentChapterWrittenAssignmentsDTO[] = chapters
            .slice()
            .sort((a, b) => a.order - b.order)
            .map((chapter) => {
                if (!chapter.chapterId) {
                    throw new Error("Chapter ID is missing");
                }

                const lessonDTOs: StudentLessonWrittenAssignmentsDTO[] = lessons
                    .filter((lesson) => lesson.chapterId === chapter.chapterId)
                    .sort((a, b) => a.order - b.order)
                    .map((lesson) => {
                        if (!lesson.lessonId) {
                            throw new Error("Lesson ID is missing");
                        }

                        const assignmentDTOs: StudentWrittenAssignmentDTO[] = assignments
                            .filter((assignment) => assignment.lessonId === lesson.lessonId)
                            .map((assignment) => {
                                if (!assignment.writtenAssignmentId) {
                                    throw new Error("Written assignment ID is missing");
                                }

                                return {
                                    writtenAssignmentId: assignment.writtenAssignmentId,
                                    lessonId: assignment.lessonId,
                                    title: assignment.title,
                                    description: assignment.description,
                                    maxMarks: assignment.maxMarks,
                                    dueDate: assignment.dueDate,
                                    isRequired: assignment.isRequired,
                                };
                            });

                        return {
                            lessonId: lesson.lessonId,
                            lessonTitle: lesson.title,
                            assignments: assignmentDTOs,
                        };
                    });

                return {
                    chapterId: chapter.chapterId,
                    chapterTitle: chapter.title,
                    lessons: lessonDTOs,
                };
            });

        return {
            courseId: course.courseId,
            courseTitle: course.title,
            chapters: chapterDTOs,
        };
    }
}