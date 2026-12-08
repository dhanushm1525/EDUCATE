import { Review } from "../../../domain/entities/Review";

import { IReviewRepository } from "../../../domain/repositories/courseRepositories/IReviewRepository";

import { ReviewPolicy } from "../../../domain/policies/ReviewPolicy";

import { CreateReviewDTO } from "../../dtos/review/CreateReviewDTO";

import { ICreateReviewUseCase } from "../../interfaces/review/ICreateReviewUseCase";

import { IStudentCourseAccessService } from "../../interfaces/course/IStudentCourseAccessService";

import { IReviewTransaction } from "../../interfaces/services/IReviewTransaction";

import { ReviewCreationMapper } from "../../mappers/ReviewCreationMapper";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class CreateReviewUseCase implements ICreateReviewUseCase {
    constructor(
        private readonly _reviewRepository: IReviewRepository,
        private readonly _studentCourseAccessService: IStudentCourseAccessService,
        private readonly _reviewTransaction: IReviewTransaction,
    ) { }

    async execute(
        dto: CreateReviewDTO,
        userId: string,
    ): Promise<Review> {

        ReviewPolicy.validate(dto.rating, dto.comment);

        const course =
            await this._studentCourseAccessService.getEnrolledCourse(
                userId,
                dto.courseId,
            );

        if (course.teacherId === userId) {
            throw new AppError(
                "You cannot review your own course",
                HttpStatusCode.FORBIDDEN,
            );
        }

        const existingReview =
            await this._reviewRepository.findByUserAndCourse(
                userId,
                dto.courseId,
            );

        if (existingReview) {
            throw new AppError(
                "You have already reviewed this course",
                HttpStatusCode.CONFLICT,
            );
        }

        const review = ReviewCreationMapper.toEntity(
            dto,
            userId,
        );

        return this._reviewTransaction.createReview(review);
    }
}