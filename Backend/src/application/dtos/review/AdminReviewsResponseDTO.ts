import { AdminReviewResponseDTO } from "./AdminReviewResponseDTO";

export interface AdminReviewsResponseDTO {
  reviews: AdminReviewResponseDTO[];

  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
