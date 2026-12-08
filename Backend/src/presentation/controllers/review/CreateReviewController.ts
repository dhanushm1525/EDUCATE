import { Request, Response, NextFunction } from "express";

import { ICreateReviewUseCase } from "../../../application/interfaces/review/ICreateReviewUseCase";

import {
    courseReviewParamsSchema,
    createReviewSchema,
} from "../../../shared/schema/review/reviewSchema";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class CreateReviewController {
    constructor(
        private readonly _createReviewUseCase: ICreateReviewUseCase,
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

            const body =
                createReviewSchema.parse(req.body);

            const review =
                await this._createReviewUseCase.execute(
                    {
                        courseId,
                        ...body,
                    },
                    req.user.userId,
                );

            res.status(HttpStatusCode.CREATED).json({
                success: true,
                message: "Review created successfully",
                data: review,
            });
        } catch (error) {
            next(error);
        }
    }
}