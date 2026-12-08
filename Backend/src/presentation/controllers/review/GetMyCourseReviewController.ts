import { Request, Response, NextFunction } from "express";

import { IGetMyCourseReviewUseCase } from "../../../application/interfaces/review/IGetMyCourseReviewUseCase";

import { courseReviewParamsSchema } from "../../../shared/schema/review/reviewSchema";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class GetMyCourseReviewController {
    constructor(
        private readonly _getMyCourseReviewUseCase: IGetMyCourseReviewUseCase,
    ) {}

    async handle(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            if (!req.user) {
                throw new AppError(
                    AUTH_MESSAGES.AUTHENTICATION_REQUIRED,
                    HttpStatusCode.UNAUTHORIZED,
                );
            }

            const { courseId } =
                courseReviewParamsSchema.parse(req.params);

            const review =
                await this._getMyCourseReviewUseCase.execute(
                    courseId,
                    req.user.userId,
                );

            res.status(HttpStatusCode.OK).json({
                success: true,
                data: review,
            });
        } catch (error) {
            next(error);
        }
    }
}