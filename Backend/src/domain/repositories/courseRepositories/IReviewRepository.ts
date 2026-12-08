import { Review } from "../../entities/Review";

export interface ReviewStatistics {
    averageRating: number;
    totalReviews: number;
}

export interface ReviewPagination {
    reviews: Review[];
    total: number;
}

export interface IReviewRepository {
    findById(
        reviewId: string,
    ): Promise<Review | null>;

    findByUserAndCourse(
        userId: string,
        courseId: string,
    ): Promise<Review | null>;

    findByCourseId(
        courseId: string,
        page: number,
        limit: number,
    ): Promise<ReviewPagination>;

    findAll(
        page: number,
        limit: number,
    ): Promise<ReviewPagination>;
}