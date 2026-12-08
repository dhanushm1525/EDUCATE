import { Request, Response, NextFunction } from "express";

import { IGetCourseReviewsUseCase } from "../../../application/interfaces/review/IGetCourseReviewsUseCase";

import {
    courseReviewParamsSchema,
    reviewPaginationSchema,
} from "../../../shared/schema/review/reviewSchema";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetCourseReviewsController {
    constructor(
        private readonly _getCourseReviewsUseCase: IGetCourseReviewsUseCase,
    ) {}

    async handle(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const { courseId } =
                courseReviewParamsSchema.parse(req.params);

            const { page, limit } =
                reviewPaginationSchema.parse(req.query);

            const result =
                await this._getCourseReviewsUseCase.execute(
                    courseId,
                    page,
                    limit,
                );

            res.status(HttpStatusCode.OK).json({
                success: true,
                data: result,
            });
        } catch (error) {
            next(error);
        }
    }
}