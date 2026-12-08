import { PaginatedReviewsDTO } from "../../dtos/review/PaginatedReviewsDTO";

export interface IGetCourseReviewsUseCase {
    execute(
        courseId: string,
        page: number,
        limit: number,
    ): Promise<PaginatedReviewsDTO>;
}