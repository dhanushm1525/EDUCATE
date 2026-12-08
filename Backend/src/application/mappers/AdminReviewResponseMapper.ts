import { Review } from "../../domain/entities/Review";
import { User } from "../../domain/entities/User";
import { Course } from "../../domain/entities/Course";

import { AdminReviewResponseDTO } from "../dtos/review/AdminReviewResponseDTO";

import { ReviewResponseMapper } from "./ReviewResponseMapper";

export class AdminReviewResponseMapper {
    static toDTO(
        review: Review,
        user?: User,
        course?: Course,
    ): AdminReviewResponseDTO {
        return {
            ...ReviewResponseMapper.toDTO(review, user),

            course: {
                courseId: review.courseId,
                title: course?.title ?? "Unknown course",
            },
        };
    }

    static toDTOList(
        reviews: Review[],
        users: User[],
        courses: Course[],
    ): AdminReviewResponseDTO[] {
        const userMap = new Map<string, User>();

        const courseMap = new Map<string, Course>();

        for (const user of users) {
            if (user.id) {
                userMap.set(user.id, user);
            }
        }

        for (const course of courses) {
            if (course.courseId) {
                courseMap.set(course.courseId, course);
            }
        }

        return reviews.map((review) =>
            this.toDTO(
                review,
                userMap.get(review.userId),
                courseMap.get(review.courseId),
            ),
        );
    }
}