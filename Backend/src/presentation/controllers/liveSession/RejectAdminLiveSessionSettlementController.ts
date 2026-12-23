import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IRejectAdminLiveSessionSettlementUseCase } from "../../../application/interfaces/liveSession/IRejectAdminLiveSessionSettlementUseCase";

import {
    adminLiveSessionSettlementParamsSchema,
    rejectAdminLiveSessionSettlementBodySchema,
} from "../../../shared/schema/liveSession/adminLiveSessionSettlementReviewSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

// ============================================
// ADMIN SETTLEMENT REJECTION CONTROLLER
// ============================================

export class RejectAdminLiveSessionSettlementController {
    constructor(
        private readonly _rejectSettlementUseCase:
            IRejectAdminLiveSessionSettlementUseCase,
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
            // VALIDATE ROUTE PARAMETERS
            // ============================================

            const { liveSessionId } =
                adminLiveSessionSettlementParamsSchema
                    .parse(req.params);

            // ============================================
            // VALIDATE REQUEST BODY
            // ============================================

            const {
                reason,

                expectedUpdatedAt,
            } =
                rejectAdminLiveSessionSettlementBodySchema
                    .parse(req.body);

            // ============================================
            // EXECUTE SETTLEMENT REJECTION
            // ============================================

            const result =
                await this._rejectSettlementUseCase
                    .execute({
                        liveSessionId,

                        adminId:
                            req.user.userId,

                        reason,

                        expectedUpdatedAt,
                    });

            // ============================================
            // BUILD RESPONSE MESSAGE
            // ============================================

            const message =
                result.outcome === "already_rejected"
                    ? "Live session settlement has already been rejected"
                    : "Live session settlement rejected and refund requests recorded";

            // ============================================
            // SEND RESPONSE
            // ============================================

            res.setHeader(
                "Cache-Control",

                "no-store",
            );

            res.status(HttpStatusCode.OK).json({
                success: true,

                message,

                data: result,
            });
        } catch (error: unknown) {
            next(error);
        }
    }
}