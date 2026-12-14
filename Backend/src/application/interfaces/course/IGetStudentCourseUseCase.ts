import { Course } from "../../../domain/entities/Course";

export interface IGetStudentCourseUseCase {
  execute(courseId: string, userId: string): Promise<Course>;
}
