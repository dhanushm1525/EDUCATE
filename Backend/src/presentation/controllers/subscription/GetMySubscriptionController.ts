import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IGetMySubscriptionUseCase } from "../../../application/interfaces/subscription/IGetMySubscriptionUseCase";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

// ============================================
// GET MY SUBSCRIPTION CONTROLLER
// ============================================

export class GetMySubscriptionController {
    constructor(
        private readonly _useCase:
            IGetMySubscriptionUseCase,
    ) { }

    async handle(
        req: Request,

        res: Response,

        next: NextFunction,
    ): Promise<void> {
        try {
            // ============================================
            // VALIDATE AUTHENTICATED LEARNER
            // ============================================

            if (!req.user) {
                throw new AppError(
                    "Unauthorized",

                    HttpStatusCode.UNAUTHORIZED,
                );
            }

            // ============================================
            // RETRIEVE LEARNER SUBSCRIPTION
            // ============================================

            const result =
                await this._useCase.execute(
                    req.user.userId,
                );

            res.status(HttpStatusCode.OK).json({
                success: true,

                message:
                    "Subscription details retrieved successfully",

                data: result,
            });
        } catch (error) {
            next(error);
        }
    }
}