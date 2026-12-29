import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IGetAdminSubscriptionsUseCase } from "../../../application/interfaces/subscription/IGetAdminSubscriptionsUseCase";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

// ============================================
// GET ADMIN SUBSCRIPTIONS CONTROLLER
// ============================================

export class GetAdminSubscriptionsController {
    constructor(
        private readonly _useCase:
            IGetAdminSubscriptionsUseCase,
    ) { }

    async handle(
        req: Request,

        res: Response,

        next: NextFunction,
    ): Promise<void> {
        try {
            // ============================================
            // VALIDATE AUTHENTICATED USER
            // ============================================

            if (!req.user) {
                throw new AppError(
                    "Unauthorized",

                    HttpStatusCode.UNAUTHORIZED,
                );
            }

            // ============================================
            // EXTRACT QUERY PARAMETERS
            // ============================================

            const {
                page,

                limit,

                status,
            } = req.query;

            if (
                (page !== undefined &&
                    typeof page !== "string") ||
                (limit !== undefined &&
                    typeof limit !== "string") ||
                (status !== undefined &&
                    typeof status !== "string")
            ) {
                throw new AppError(
                    "Invalid subscription query parameters",

                    HttpStatusCode.BAD_REQUEST,
                );
            }

            // ============================================
            // RETRIEVE ADMIN SUBSCRIPTIONS
            // ============================================

            const result =
                await this._useCase.execute({
                    page:
                        page === undefined
                            ? 1
                            : Number(page),

                    limit:
                        limit === undefined
                            ? 10
                            : Number(limit),

                    status,
                });

            res.status(HttpStatusCode.OK).json({
                success: true,

                message:
                    "Subscriptions retrieved successfully",

                data: result,
            });
        } catch (error) {
            next(error);
        }
    }
}