import { Course } from "../../../domain/entities/Course";
import { UserRole } from "../../../shared/enums/UserRole";

export interface IUnpublishCourseUseCase {
  execute(
    courseId: string,
    userId: string,
    role: UserRole,
  ): Promise<Course>;
}