
import { ConfirmWrittenAssignmentSubmissionDTO } from "../../dtos/writtenAssignment/ConfirmWrittenAssignmentSubmissionDTO";
import { WrittenAssignmentSubmission } from "../../../domain/entities/WrittenAssignmentSubmission";

export interface IConfirmWrittenAssignmentSubmissionUseCase {
    execute(
        writtenAssignmentId: string,
        userId: string,
        dto: ConfirmWrittenAssignmentSubmissionDTO,
    ): Promise<WrittenAssignmentSubmission>;
}
