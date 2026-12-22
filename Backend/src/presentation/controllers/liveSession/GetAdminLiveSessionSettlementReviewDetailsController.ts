import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IGetAdminLiveSessionSettlementReviewDetailsUseCase } from "../../../application/interfaces/liveSession/IGetAdminLiveSessionSettlementReviewDetailsUseCase";

import {
    adminLiveSessionSettlementParamsSchema,
    getAdminLiveSessionSettlementReviewDetailsQuerySchema,
} from "../../../shared/schema/liveSession/adminLiveSessionSettlementReviewSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class GetAdminLiveSessionSettlementReviewDetailsController {
    constructor(
        private readonly _getAdminLiveSessionSettlementReviewDetailsUseCase:
            IGetAdminLiveSessionSettlementReviewDetailsUseCase,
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
            // VALIDATE LIVE SESSION ID
            // ========================================

            const { liveSessionId } =
                adminLiveSessionSettlementParamsSchema.parse(
                    req.params,
                );

            // ========================================
            // VALIDATE BOOKING PAGINATION
            // ========================================

            const dto =
                getAdminLiveSessionSettlementReviewDetailsQuerySchema.parse(
                    req.query,
                );

            // ========================================
            // EXECUTE USE CASE
            // ========================================

            const result =
                await this._getAdminLiveSessionSettlementReviewDetailsUseCase.execute(
                    liveSessionId,

                    dto,
                );

            // ========================================
            // RETURN RESPONSE
            // ========================================

            res.setHeader(
                "Cache-Control",

                "no-store",
            );

            res.status(HttpStatusCode.OK).json({
                success: true,

                message:
                    "Live session settlement review details retrieved successfully",

                data: result,
            });
        } catch (error) {
            next(error);
        }
    }
}