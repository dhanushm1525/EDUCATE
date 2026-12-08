import { IReviewRepository } from "../../../domain/repositories/courseRepositories/IReviewRepository";

import { ICourseRepository } from "../../../domain/repositories/courseRepositories/ICourseRepository";

import { IUserRepository } from "../../../domain/repositories/userRepositories/IUserRepository";

import { IGetCourseReviewsUseCase } from "../../interfaces/review/IGetCourseReviewsUseCase";

import { PaginatedReviewsDTO } from "../../dtos/review/PaginatedReviewsDTO";

import { ReviewResponseMapper } from "../../mappers/ReviewResponseMapper";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetCourseReviewsUseCase
    implements IGetCourseReviewsUseCase {

    constructor(
        private readonly _reviewRepository: IReviewRepository,
        private readonly _courseRepository: ICourseRepository,
        private readonly _userRepository: IUserRepository,
    ) {}

    async execute(
        courseId: string,
        page: number,
        limit: number,
    ): Promise<PaginatedReviewsDTO> {

        if (
            !Number.isSafeInteger(page) ||
            page < 1 ||
            !Number.isInteger(limit) ||
            limit < 1 ||
            limit > 50 ||
            !Number.isSafeInteger((page - 1) * limit)
        ) {
            throw new AppError(
                "Invalid pagination parameters",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        const course =
            await this._courseRepository.findPublishedById(
                courseId,
            );

        if (!course) {
            throw new AppError(
                "Course not found",
                HttpStatusCode.NOT_FOUND,
            );
        }

        const { reviews, total } =
            await this._reviewRepository.findByCourseId(
                courseId,
                page,
                limit,
            );

        const userIds = [
            ...new Set(
                reviews.map((review) => review.userId),
            ),
        ];

        const users = userIds.length
            ? await this._userRepository.findByIds(userIds)
            : [];

        return {
            reviews: ReviewResponseMapper.toDTOList(
                reviews,
                users,
            ),

            averageRating: course.averageRating ?? 0,
            totalReviews: course.totalReviews ?? 0,

            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        };
    }
}