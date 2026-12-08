import { Request, Response, NextFunction } from "express";

import { IGetAllReviewsUseCase } from "../../../application/interfaces/review/IGetAllReviewsUseCase";

import { reviewPaginationSchema } from "../../../shared/schema/review/reviewSchema";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetAllReviewsController {
    constructor(
        private readonly _getAllReviewsUseCase: IGetAllReviewsUseCase,
    ) {}

    async handle(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const { page, limit } =
                reviewPaginationSchema.parse(req.query);

            const result =
                await this._getAllReviewsUseCase.execute(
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