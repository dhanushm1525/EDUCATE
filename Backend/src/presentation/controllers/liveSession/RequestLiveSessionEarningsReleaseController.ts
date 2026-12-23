import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IRequestLiveSessionEarningsReleaseUseCase } from "../../../application/interfaces/liveSession/IRequestLiveSessionEarningsReleaseUseCase";

import {
    liveSessionIdParamsSchema,
    requestLiveSessionEarningsReleaseBodySchema,
} from "../../../shared/schema/liveSession/liveSessionSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class RequestLiveSessionEarningsReleaseController {
    constructor(
        private readonly _requestEarningsReleaseUseCase:
            IRequestLiveSessionEarningsReleaseUseCase,
    ) { }

    async handle(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            // ============================================
            // VERIFY AUTHENTICATION
            // ============================================

            if (!req.user) {
                throw new AppError(
                    "Unauthorized",
                    HttpStatusCode.UNAUTHORIZED,
                );
            }

            // ============================================
            // VALIDATE REQUEST PARAMETERS
            // ============================================

            const { liveSessionId } =
                liveSessionIdParamsSchema.parse(
                    req.params,
                );

            // ============================================
            // VALIDATE REQUEST BODY
            // ============================================

            const { reason } =
                requestLiveSessionEarningsReleaseBodySchema
                    .parse(req.body);

            // ============================================
            // EXECUTE USE CASE
            // ============================================

            const result =
                await this._requestEarningsReleaseUseCase
                    .execute({
                        liveSessionId,

                        teacherId: req.user.userId,

                        reason,
                    });

            // ============================================
            // SEND RESPONSE
            // ============================================

            res.setHeader(
                "Cache-Control",
                "no-store",
            );

            res.status(HttpStatusCode.OK).json({
                success: true,

                message:
                    "Earnings release request submitted successfully",

                data: result,
            });
        } catch (error: unknown) {
            next(error);
        }
    }
}