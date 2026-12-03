
import { WrittenAssignmentSubmissionStatus } from "../../../domain/entities/WrittenAssignmentSubmission";

export interface TeacherWrittenAssignmentSubmissionDTO {
    submissionId: string;
    writtenAssignmentId: string;

    student: {
        userId: string;
        firstName: string;
        lastName: string;
        email: string;
        avatar?: string;
    };

    status: WrittenAssignmentSubmissionStatus;

    submittedAt: Date;
    reviewedAt?: Date;

    marksAwarded?: number;
    maxMarks: number;

    teacherFeedback?: string;
}
