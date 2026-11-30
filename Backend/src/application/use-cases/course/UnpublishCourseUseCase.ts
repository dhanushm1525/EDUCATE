import { Course } from "../../../domain/entities/Course";
import { ICourseRepository } from "../../../domain/repositories/courseRepositories/ICourseRepository";
import { CourseStatus } from "../../../shared/enums/CourseStatus";
import { UserRole } from "../../../shared/enums/UserRole";
import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { IUnpublishCourseUseCase } from "../../interfaces/course/IUnpublishCourseUseCase";

export class UnpublishCourseUseCase implements IUnpublishCourseUseCase {
    constructor(
        private readonly _courseRepository: ICourseRepository,
    ) { }

    async execute(
        courseId: string,
        userId: string,
        role: UserRole,
    ): Promise<Course> {
        const course = await this._courseRepository.findById(courseId);

        if (!course) {
            throw new AppError("Course not found", HttpStatusCode.NOT_FOUND);
        }

        // Only admins and teachers can unpublish courses.
        if (role !== UserRole.ADMIN && role !== UserRole.TEACHER) {
            throw new AppError(
                "You are not authorized to unpublish this course",
                HttpStatusCode.FORBIDDEN,
            );
        }

        // Teachers can only unpublish their own courses.
        // Admins can unpublish any course.
        if (role === UserRole.TEACHER && course.teacherId !== userId) {
            throw new AppError(
                "You are not authorized to unpublish this course",
                HttpStatusCode.FORBIDDEN,
            );
        }

        if (course.status !== CourseStatus.PUBLISHED) {
            throw new AppError(
                "Only published courses can be unpublished",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const updatedCourse = await this._courseRepository.update(courseId, {
            status: CourseStatus.UNPUBLISHED,
        });

        if (!updatedCourse) {
            throw new AppError(
                "Failed to unpublish course",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        return updatedCourse;
    }
}