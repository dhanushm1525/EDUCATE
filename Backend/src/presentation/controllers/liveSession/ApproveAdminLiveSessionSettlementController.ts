import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IApproveAdminLiveSessionSettlementUseCase } from "../../../application/interfaces/liveSession/IApproveAdminLiveSessionSettlementUseCase";

import {
    adminLiveSessionSettlementParamsSchema,
    approveAdminLiveSessionSettlementBodySchema,
} from "../../../shared/schema/liveSession/adminLiveSessionSettlementReviewSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class ApproveAdminLiveSessionSettlementController {
    constructor(
        private readonly _approveAdminLiveSessionSettlementUseCase:
            IApproveAdminLiveSessionSettlementUseCase,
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
            // VALIDATE REQUEST BODY
            // ========================================

            const dto =
                approveAdminLiveSessionSettlementBodySchema.parse(
                    req.body,
                );

            // ========================================
            // EXECUTE SETTLEMENT APPROVAL
            // ========================================

            const result =
                await this._approveAdminLiveSessionSettlementUseCase.execute(
                    liveSessionId,

                    req.user.userId,

                    dto,
                );

            // ========================================
            // DETERMINE RESPONSE MESSAGE
            // ========================================

            const message =
                result.outcome === "already_approved"
                    ? "Live session settlement already approved"
                    : "Live session settlement approved successfully";

            // ========================================
            // RETURN RESPONSE
            // ========================================

            res.setHeader(
                "Cache-Control",

                "no-store",
            );

            res.status(HttpStatusCode.OK).json({
                success: true,

                message,

                data: result,
            });
        } catch (error) {
            next(error);
        }
    }
}