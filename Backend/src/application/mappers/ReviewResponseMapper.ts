import { Review } from "../../domain/entities/Review";
import { User } from "../../domain/entities/User";

import { ReviewResponseDTO } from "../dtos/review/ReviewResponseDTO";

export class ReviewResponseMapper {
    static toDTO(
        review: Review,
        user?: User,
    ): ReviewResponseDTO {
        if (!review.reviewId) {
            throw new Error(
                "Cannot map a review without a review ID",
            );
        }

        return {
            reviewId: review.reviewId,
            courseId: review.courseId,

            reviewer: {
                userId: review.userId,
                firstName: user?.firstName ?? "Unknown",
                lastName: user?.lastName ?? "User",
            },

            rating: review.rating,
            comment: review.comment,

            createdAt: review.createdAt.toISOString(),
            updatedAt: review.updatedAt.toISOString(),
        };
    }

    static toDTOList(
        reviews: Review[],
        users: User[],
    ): ReviewResponseDTO[] {
        const userMap = new Map<string, User>();

        for (const user of users) {
            if (user.id) {
                userMap.set(user.id, user);
            }
        }

        return reviews.map((review) =>
            this.toDTO(
                review,
                userMap.get(review.userId),
            ),
        );
    }
}