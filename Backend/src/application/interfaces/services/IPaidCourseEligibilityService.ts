import { Course } from "../../../domain/entities/Course";

export interface EligiblePaidCourse {
    course: Course;
    amount: number;
}

export interface IPaidCourseEligibilityService {
    validate(
        userId: string,
        courseId: string,
    ): Promise<EligiblePaidCourse>;
}