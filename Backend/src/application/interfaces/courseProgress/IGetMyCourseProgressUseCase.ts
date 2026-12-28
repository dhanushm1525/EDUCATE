import { CourseProgressDTO } from "../../dtos/courseProgress/CourseProgressDTO";

export interface IGetMyCourseProgressUseCase {
    execute(
        userId: string,
    ): Promise<CourseProgressDTO[]>;

    getForCourse(
        userId: string,
        courseId: string,
    ): Promise<CourseProgressDTO | null>;
}