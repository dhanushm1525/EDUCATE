import { Request, Response, NextFunction } from "express";

import { IUpdateReviewUseCase } from "../../../application/interfaces/review/IUpdateReviewUseCase";

import {
    reviewParamsSchema,
    updateReviewSchema,
} from "../../../shared/schema/review/reviewSchema";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class UpdateReviewController {
    constructor(
        private readonly _updateReviewUseCase: IUpdateReviewUseCase,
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

            const { reviewId } =
                reviewParamsSchema.parse(req.params);

            const body =
                updateReviewSchema.parse(req.body);

            const review =
                await this._updateReviewUseCase.execute(
                    reviewId,
                    body,
                    req.user.userId,
                );

            res.status(HttpStatusCode.OK).json({
                success: true,
                message: "Review updated successfully",
                data: review,
            });
        } catch (error) {
            next(error);
        }
    }
}