import { Review } from "../../domain/entities/Review";
import { CreateReviewDTO } from "../dtos/review/CreateReviewDTO";

export class ReviewCreationMapper {
    static toEntity(
        dto: CreateReviewDTO,
        userId: string,
    ): Review {
        const now = new Date();

        return {
            courseId: dto.courseId,
            userId,

            rating: dto.rating,
            comment: dto.comment?.trim() || undefined,

            createdAt: now,
            updatedAt: now,
        };
    }
}