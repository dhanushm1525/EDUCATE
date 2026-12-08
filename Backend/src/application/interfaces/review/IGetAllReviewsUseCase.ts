import { AdminReviewsResponseDTO } from "../../dtos/review/AdminReviewsResponseDTO";

export interface IGetAllReviewsUseCase {
    execute(
        page: number,
        limit: number,
    ): Promise<AdminReviewsResponseDTO>;
}