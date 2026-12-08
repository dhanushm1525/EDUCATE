export interface ReviewRecord {
    reviewId: string;
    courseId: string;
    userId: string;
    rating: number;
    comment?: string;
    createdAt: string;
    updatedAt: string;
}

export interface Reviewer {
    userId: string;
    firstName: string;
    lastName: string;
}

export interface CourseReview {
    reviewId: string;
    courseId: string;
    reviewer: Reviewer;
    rating: number;
    comment?: string;
    createdAt: string;
    updatedAt: string;
}

export interface ReviewPagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface CourseReviewsResult {
    reviews: CourseReview[];
    averageRating: number;
    totalReviews: number;
    pagination: ReviewPagination;
}

export interface AdminReviewsResult {
  reviews: AdminReview[];
  pagination: ReviewPagination;
}

export interface CreateReviewInput {
    rating: number;
    comment?: string;
}

export interface UpdateReviewInput {
    rating?: number;
    comment?: string;
}

export interface ReviewApiResponse<T> {
    success: boolean;
    message?: string;
    data: T;
}

export interface DeleteReviewResponse {
    success: boolean;
    message: string;
}

export interface AdminReview extends CourseReview {
  course: {
    courseId: string;
    title: string;
  };
}

