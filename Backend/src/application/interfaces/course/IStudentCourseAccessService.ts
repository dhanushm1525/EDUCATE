import { Course } from "../../../domain/entities/Course";

export interface IStudentCourseAccessService {
  getEnrolledCourse(userId: string, courseId: string): Promise<Course>;
}
