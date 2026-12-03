import { TeacherWrittenAssignmentSubmissionDTO } from "../../dtos/writtenAssignment/TeacherWrittenAssignmentSubmissionDTO";

export interface IGetTeacherWrittenAssignmentSubmissionsUseCase {
    execute(
        writtenAssignmentId: string,
        teacherId: string,
    ): Promise<TeacherWrittenAssignmentSubmissionDTO[]>;
}