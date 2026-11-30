import { IGetStudentCourseUseCase } from "../../interfaces/course/IGetStudentCourseUseCase";
import { IStudentCourseAccessService } from "../../interfaces/course/IStudentCourseAccessService";
import { Course } from "../../../domain/entities/Course";

export class GetStudentCourseUseCase implements IGetStudentCourseUseCase {
  constructor(
    private readonly _studentCourseAccessService: IStudentCourseAccessService,
  ) {}

  async execute(courseId: string, userId: string): Promise<Course> {
    return this._studentCourseAccessService.getEnrolledCourse(userId, courseId);
  }
}