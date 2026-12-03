import { TeacherWrittenAssignmentDownloadUrlDTO } from "../../dtos/writtenAssignment/TeacherWrittenAssignmentDownloadUrlDTO";

export interface IGenerateTeacherWrittenAssignmentDownloadUrlUseCase {
    execute(
        submissionId: string,
        teacherId: string,
    ): Promise<TeacherWrittenAssignmentDownloadUrlDTO>;
}