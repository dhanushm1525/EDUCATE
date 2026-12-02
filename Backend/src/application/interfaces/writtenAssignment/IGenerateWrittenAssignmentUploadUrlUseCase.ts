import { GenerateWrittenAssignmentUploadUrlDTO } from "../../dtos/writtenAssignment/GenerateWrittenAssignmentUploadUrlDTO";

import { GenerateWrittenAssignmentUploadUrlResponseDTO } from "../../dtos/writtenAssignment/GenerateWrittenAssignmentUploadUrlResponseDTO";

export interface IGenerateWrittenAssignmentUploadUrlUseCase {
    execute(
        writtenAssignmentId: string,
        userId: string,
        dto: GenerateWrittenAssignmentUploadUrlDTO,
    ): Promise<GenerateWrittenAssignmentUploadUrlResponseDTO>;
}