import { WrittenAssignment } from "../../../domain/entities/WrittenAssignment";

export interface TeacherWrittenAssignmentListItem {
    assignment: WrittenAssignment;
    courseId: string;
    courseTitle: string;
    chapterId: string;
    chapterTitle: string;
    lessonId: string;
    lessonTitle: string;
    totalSubmissions: number;
    pendingSubmissions: number;
    revisionSubmissions: number;
    approvedSubmissions: number;
}

export interface IGetTeacherWrittenAssignmentsUseCase {
    execute(teacherId: string): Promise<TeacherWrittenAssignmentListItem[]>;
}