import { StudentCourseWrittenAssignmentsDTO } from "../../dtos/writtenAssignment/StudentCourseWrittenAssignmentsDTO";

export interface IGetStudentCourseWrittenAssignmentsUseCase {
    execute(
        courseId: string,
        userId: string,
    ): Promise<StudentCourseWrittenAssignmentsDTO>;
}