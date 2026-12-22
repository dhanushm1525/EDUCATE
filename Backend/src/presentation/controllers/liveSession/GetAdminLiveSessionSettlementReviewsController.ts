import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IGetAdminLiveSessionSettlementReviewsUseCase } from "../../../application/interfaces/liveSession/IGetAdminLiveSessionSettlementReviewsUseCase";

import { getAdminLiveSessionSettlementReviewsQuerySchema } from "../../../shared/schema/liveSession/adminLiveSessionSettlementReviewSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetAdminLiveSessionSettlementReviewsController {
    constructor(
        private readonly _getAdminLiveSessionSettlementReviewsUseCase:
            IGetAdminLiveSessionSettlementReviewsUseCase,
    ) { }

    async handle(
        req: Request,

        res: Response,

        next: NextFunction,
    ): Promise<void> {
        try {
            // ========================================
            // VALIDATE AUTHENTICATED USER
            // ========================================

            if (!req.user) {
                throw new AppError(
                    "Unauthorized",
                    HttpStatusCode.UNAUTHORIZED,
                );
            }

            // ========================================
            // VALIDATE REQUEST QUERY
            // ========================================

            const dto =
                getAdminLiveSessionSettlementReviewsQuerySchema.parse(
                    req.query,
                );

            // ========================================
            // EXECUTE USE CASE
            // ========================================

            const result =
                await this._getAdminLiveSessionSettlementReviewsUseCase.execute(
                    dto,
                );

            // ========================================
            // RETURN RESPONSE
            // ========================================

            res.setHeader("Cache-Control", "no-store");

            res.status(HttpStatusCode.OK).json({
                success: true,

                message:
                    "Live session settlement reviews retrieved successfully",

                data: result,
            });
        } catch (error) {
            next(error);
        }
    }
}