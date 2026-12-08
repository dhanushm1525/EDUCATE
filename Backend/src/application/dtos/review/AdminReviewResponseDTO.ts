import { ReviewResponseDTO } from "./ReviewResponseDTO";

export interface AdminReviewResponseDTO
  extends ReviewResponseDTO {
  course: {
    courseId: string;
    title: string;
  };
}