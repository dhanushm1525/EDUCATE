import { Course } from "../../domain/entities/Course";
import { ICourseRepository } from "../../domain/repositories/courseRepositories/ICourseRepository";
import { IEnrollmentRepository } from "../../domain/repositories/courseRepositories/IEnrollmentRepository";
import { EnrollmentStatus } from "../../domain/entities/Enrollment";
import { AppError } from "../../shared/errors/AppError";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";
import { IStudentCourseAccessService } from "../interfaces/course/IStudentCourseAccessService";

export class StudentCourseAccessService implements IStudentCourseAccessService {
  constructor(
    private readonly _courseRepository: ICourseRepository,
    private readonly _enrollmentRepository: IEnrollmentRepository,
  ) {}

  async getEnrolledCourse(userId: string, courseId: string): Promise<Course> {
    if (
      !/^[a-f\d]{24}$/i.test(userId) ||
      !/^[a-f\d]{24}$/i.test(courseId)
    ) {
      throw new AppError("Invalid user or course ID", HttpStatusCode.BAD_REQUEST);
    }

    const enrollment = await this._enrollmentRepository.findByUserAndCourse(
      userId,
      courseId,
    );

    if (!enrollment || enrollment.status !== EnrollmentStatus.ACTIVE) {
      throw new AppError(
        "You must be actively enrolled to access this course",
        HttpStatusCode.FORBIDDEN,
      );
    }

    const course = await this._courseRepository.findById(courseId);

    if (!course) {
      throw new AppError("Course not found", HttpStatusCode.NOT_FOUND);
    }

    return course;
  }
}