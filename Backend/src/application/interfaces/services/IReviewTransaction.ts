import { Review } from "../../../domain/entities/Review";

export interface IReviewTransaction {
    createReview(review: Review): Promise<Review>;

    updateReview(
        reviewId: string,
        changes: Partial<Pick<Review, "rating" | "comment">>,
    ): Promise<Review | null>;

    deleteReview(reviewId: string): Promise<boolean>;
}