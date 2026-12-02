
import { WrittenAssignment } from "../../../domain/entities/WrittenAssignment";
import { CreateWrittenAssignmentDTO } from "../../dtos/writtenAssignment/CreateWrittenAssignmentDTO";

export interface ICreateWrittenAssignmentUseCase {
    execute(
        dto: CreateWrittenAssignmentDTO,
        teacherId: string,
    ): Promise<WrittenAssignment>;
}
