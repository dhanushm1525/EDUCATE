import { AppError } from "../../shared/errors/AppError";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class ReviewPolicy {
    static validateRating(rating: number): void {
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            throw new AppError(
                "Rating must be an integer between 1 and 5",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    static validateComment(comment?: string): void {
        if (comment === undefined) {
            return;
        }

        if (comment.trim().length > 1000) {
            throw new AppError(
                "Review comment cannot exceed 1000 characters",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    static validate(rating: number, comment?: string): void {
        this.validateRating(rating);
        this.validateComment(comment);
    }
}