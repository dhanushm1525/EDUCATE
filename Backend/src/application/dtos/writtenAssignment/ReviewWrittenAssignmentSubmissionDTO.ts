
import { WrittenAssignmentSubmissionStatus } from "../../../domain/entities/WrittenAssignmentSubmission";

export interface ReviewWrittenAssignmentSubmissionDTO {
    marksAwarded: number;
    teacherFeedback: string;
    decision:
        | WrittenAssignmentSubmissionStatus.APPROVED
        | WrittenAssignmentSubmissionStatus.NEEDS_REVISION;
}
