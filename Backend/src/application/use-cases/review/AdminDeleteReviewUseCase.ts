import { IAdminDeleteReviewUseCase } from "../../interfaces/review/IAdminDeleteReviewUseCase";

import { IReviewTransaction } from "../../interfaces/services/IReviewTransaction";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class AdminDeleteReviewUseCase
    implements IAdminDeleteReviewUseCase {

    constructor(
        private readonly _reviewTransaction: IReviewTransaction,
    ) {}

    async execute(reviewId: string): Promise<void> {
        const deleted =
            await this._reviewTransaction.deleteReview(
                reviewId,
            );

        if (!deleted) {
            throw new AppError(
                "Review not found",
                HttpStatusCode.NOT_FOUND,
            );
        }
    }
}