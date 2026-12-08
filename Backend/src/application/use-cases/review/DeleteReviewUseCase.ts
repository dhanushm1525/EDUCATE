import { IReviewRepository } from "../../../domain/repositories/courseRepositories/IReviewRepository";

import { IDeleteReviewUseCase } from "../../interfaces/review/IDeleteReviewUseCase";

import { IReviewTransaction } from "../../interfaces/services/IReviewTransaction";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class DeleteReviewUseCase implements IDeleteReviewUseCase {
    constructor(
        private readonly _reviewRepository: IReviewRepository,
        private readonly _reviewTransaction: IReviewTransaction,
    ) { }

    async execute(
        reviewId: string,
        userId: string,
    ): Promise<void> {
        const review =
            await this._reviewRepository.findById(reviewId);

        if (!review) {
            throw new AppError(
                "Review not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        if (review.userId !== userId) {
            throw new AppError(
                "You can only delete your own review",
                HttpStatusCode.FORBIDDEN,
            );
        }

        const deleted =
            await this._reviewTransaction.deleteReview(reviewId);

        if (!deleted) {
            throw new AppError(
                "Review not found",
                HttpStatusCode.NOT_FOUND,
            );
        }
    }
}