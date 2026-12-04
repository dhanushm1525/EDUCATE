
import { WrittenAssignmentSubmissionStatus } from "../../../domain/entities/WrittenAssignmentSubmission";

export interface StudentWrittenAssignmentSubmissionDTO {
    submissionId?: string;
    status: WrittenAssignmentSubmissionStatus;
    submittedAt: Date;
    reviewedAt?: Date;
    marksAwarded?: number;
    teacherFeedback?: string;
}

export interface StudentWrittenAssignmentDTO {
    writtenAssignmentId: string;
    lessonId: string;
    title: string;
    description?: string;
    maxMarks: number;
    dueDate?: Date | null;
    isRequired: boolean;
    submission?: StudentWrittenAssignmentSubmissionDTO;
}

export interface StudentLessonWrittenAssignmentsDTO {
    lessonId: string;
    lessonTitle: string;
    assignments: StudentWrittenAssignmentDTO[];
}

export interface StudentChapterWrittenAssignmentsDTO {
    chapterId: string;
    chapterTitle: string;
    lessons: StudentLessonWrittenAssignmentsDTO[];
}

export interface StudentCourseWrittenAssignmentsDTO {
    courseId: string;
    courseTitle: string;
    chapters: StudentChapterWrittenAssignmentsDTO[];
}
