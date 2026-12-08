import { Review } from "../../domain/entities/Review";

import { ReviewDocument } from "../database/models/ReviewModel";

export class ReviewPersistenceMapper {
    static toPersistence(review: Review) {
        return {
            courseId: review.courseId,
            userId: review.userId,
            rating: review.rating,
            comment: review.comment,
        };
    }

    static toDomain(document: ReviewDocument): Review {
        return {
            reviewId: document._id.toString(),

            courseId: document.courseId.toString(),
            userId: document.userId.toString(),

            rating: document.rating,
            comment: document.comment,

            createdAt: document.createdAt,
            updatedAt: document.updatedAt,
        };
    }

    static toPersistenceUpdate(
        review: Partial<Pick<Review, "rating" | "comment">>,
    ) {
        return {
            ...(review.rating !== undefined && {
                rating: review.rating,
            }),

            ...(review.comment !== undefined && {
                comment: review.comment,
            }),
        };
    }
}