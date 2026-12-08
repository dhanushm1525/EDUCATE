import { Request, Response, NextFunction } from "express";

import { IAdminDeleteReviewUseCase } from "../../../application/interfaces/review/IAdminDeleteReviewUseCase";

import { reviewParamsSchema } from "../../../shared/schema/review/reviewSchema";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class AdminDeleteReviewController {
    constructor(
        private readonly _adminDeleteReviewUseCase: IAdminDeleteReviewUseCase,
    ) {}

    async handle(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const { reviewId } =
                reviewParamsSchema.parse(req.params);

            await this._adminDeleteReviewUseCase.execute(
                reviewId,
            );

            res.status(HttpStatusCode.OK).json({
                success: true,
                message: "Review removed successfully",
            });
        } catch (error) {
            next(error);
        }
    }
}