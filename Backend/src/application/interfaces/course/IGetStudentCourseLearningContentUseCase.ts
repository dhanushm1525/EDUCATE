import { CourseLearningContentDTO } from "../../dtos/courses/CourseLearningContentDTO";

export interface IGetStudentCourseLearningContentUseCase {
  execute(courseId: string, userId: string): Promise<CourseLearningContentDTO>;
}
