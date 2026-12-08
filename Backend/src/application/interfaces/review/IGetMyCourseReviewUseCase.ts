import { Review } from "../../../domain/entities/Review";

export interface IGetMyCourseReviewUseCase {
    execute(
        courseId: string,
        userId: string,
    ): Promise<Review | null>;
}