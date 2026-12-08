export interface ReviewResponseDTO {
    reviewId: string;
    courseId: string;

    reviewer: {
        userId: string;
        firstName: string;
        lastName: string;
    };

    rating: number;
    comment?: string;

    createdAt: string;
    updatedAt: string;
}