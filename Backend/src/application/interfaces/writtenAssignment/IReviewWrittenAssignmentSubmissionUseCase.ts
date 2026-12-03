
import { WrittenAssignmentSubmission } from "../../../domain/entities/WrittenAssignmentSubmission";

import { ReviewWrittenAssignmentSubmissionDTO } from "../../dtos/writtenAssignment/ReviewWrittenAssignmentSubmissionDTO";

export interface IReviewWrittenAssignmentSubmissionUseCase {
    execute(
        submissionId: string,
        teacherId: string,
        dto: ReviewWrittenAssignmentSubmissionDTO,
    ): Promise<WrittenAssignmentSubmission>;
}
