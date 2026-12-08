import { Request, Response, NextFunction } from "express";

import { IDeleteReviewUseCase } from "../../../application/interfaces/review/IDeleteReviewUseCase";

import { reviewParamsSchema } from "../../../shared/schema/review/reviewSchema";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";
import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class DeleteReviewController {
    constructor(
        private readonly _deleteReviewUseCase: IDeleteReviewUseCase,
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

            await this._deleteReviewUseCase.execute(
                reviewId,
                req.user.userId,
            );

            res.status(HttpStatusCode.OK).json({
                success: true,
                message: "Review deleted successfully",
            });
        } catch (error) {
            next(error);
        }
    }
}