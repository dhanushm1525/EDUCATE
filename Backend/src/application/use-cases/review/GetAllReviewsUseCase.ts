import { IReviewRepository } from "../../../domain/repositories/courseRepositories/IReviewRepository";
import { ICourseRepository } from "../../../domain/repositories/courseRepositories/ICourseRepository";
import { IUserRepository } from "../../../domain/repositories/userRepositories/IUserRepository";

import { IGetAllReviewsUseCase } from "../../interfaces/review/IGetAllReviewsUseCase";

import { AdminReviewsResponseDTO } from "../../dtos/review/AdminReviewsResponseDTO";

import { AdminReviewResponseMapper } from "../../mappers/AdminReviewResponseMapper";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetAllReviewsUseCase
    implements IGetAllReviewsUseCase {
    constructor(
        private readonly _reviewRepository: IReviewRepository,
        private readonly _userRepository: IUserRepository,
        private readonly _courseRepository: ICourseRepository,
    ) { }

    async execute(
        page: number,
        limit: number,
    ): Promise<AdminReviewsResponseDTO> {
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

        const { reviews, total } =
            await this._reviewRepository.findAll(
                page,
                limit,
            );

        const userIds = [
            ...new Set(
                reviews.map((review) => review.userId),
            ),
        ];

        const courseIds = [
            ...new Set(
                reviews.map((review) => review.courseId),
            ),
        ];

        // Fetch users and courses concurrently.
        const [users, courses] = await Promise.all([
            userIds.length > 0
                ? this._userRepository.findByIds(userIds)
                : Promise.resolve([]),

            courseIds.length > 0
                ? this._courseRepository.findByIds(courseIds)
                : Promise.resolve([]),
        ]);

        return {
            reviews: AdminReviewResponseMapper.toDTOList(
                reviews,
                users,
                courses,
            ),

            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        };
    }
}