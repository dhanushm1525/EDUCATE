import { Review } from "../../../domain/entities/Review";

import { IReviewRepository } from "../../../domain/repositories/courseRepositories/IReviewRepository";

import { IGetMyCourseReviewUseCase } from "../../interfaces/review/IGetMyCourseReviewUseCase";

export class GetMyCourseReviewUseCase
    implements IGetMyCourseReviewUseCase {

    constructor(
        private readonly _reviewRepository: IReviewRepository,
    ) {}

    async execute(
        courseId: string,
        userId: string,
    ): Promise<Review | null> {
        return this._reviewRepository.findByUserAndCourse(
            userId,
            courseId,
        );
    }
}