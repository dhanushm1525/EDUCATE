import { Review } from "../../../domain/entities/Review";

import { IReviewRepository } from "../../../domain/repositories/courseRepositories/IReviewRepository";

import { ReviewPolicy } from "../../../domain/policies/ReviewPolicy";

import { UpdateReviewDTO } from "../../dtos/review/UpdateReviewDTO";

import { IUpdateReviewUseCase } from "../../interfaces/review/IUpdateReviewUseCase";

import { IReviewTransaction } from "../../interfaces/services/IReviewTransaction";

import { IStudentCourseAccessService } from "../../interfaces/course/IStudentCourseAccessService";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class UpdateReviewUseCase implements IUpdateReviewUseCase {
    constructor(
        private readonly _reviewRepository: IReviewRepository,
        private readonly _studentCourseAccessService: IStudentCourseAccessService,
        private readonly _reviewTransaction: IReviewTransaction,
    ) { }

    async execute(
        reviewId: string,
        dto: UpdateReviewDTO,
        userId: string,
    ): Promise<Review> {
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
                "You can only update your own review",
                HttpStatusCode.FORBIDDEN,
            );
        }

        const course =
            await this._studentCourseAccessService.getEnrolledCourse(
                userId,
                review.courseId,
            );

        if (course.teacherId === userId) {
            throw new AppError(
                "You cannot review your own course",
                HttpStatusCode.FORBIDDEN,
            );
        }

        if (
            dto.rating === undefined &&
            dto.comment === undefined
        ) {
            throw new AppError(
                "At least one field must be provided",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const changes: Partial<
            Pick<Review, "rating" | "comment">
        > = {};

        if (dto.rating !== undefined) {
            ReviewPolicy.validateRating(dto.rating);

            changes.rating = dto.rating;
        }

        if (dto.comment !== undefined) {
            ReviewPolicy.validateComment(dto.comment);

            changes.comment = dto.comment.trim();
        }

        const updatedReview =
            await this._reviewTransaction.updateReview(
                reviewId,
                changes,
            );

        if (!updatedReview) {
            throw new AppError(
                "Review not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        return updatedReview;
    }
}