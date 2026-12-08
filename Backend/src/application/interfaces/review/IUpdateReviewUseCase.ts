import { Review } from "../../../domain/entities/Review";
import { UpdateReviewDTO } from "../../dtos/review/UpdateReviewDTO";

export interface IUpdateReviewUseCase {
    execute(
        reviewId: string,
        dto: UpdateReviewDTO,
        userId: string,
    ): Promise<Review>;
}