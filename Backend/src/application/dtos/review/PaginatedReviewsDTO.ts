import { ReviewResponseDTO } from "./ReviewResponseDTO";

export interface PaginatedReviewsDTO {
    reviews: ReviewResponseDTO[];

    averageRating: number;
    totalReviews: number;

    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}