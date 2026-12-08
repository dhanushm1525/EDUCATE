import { Review } from "../../../domain/entities/Review";
import { CreateReviewDTO } from "../../dtos/review/CreateReviewDTO";

export interface ICreateReviewUseCase {
    execute(
        dto: CreateReviewDTO,
        userId: string,
    ): Promise<Review>;
}