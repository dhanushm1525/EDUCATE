import {
    Request,
    Response,
    NextFunction,
} from "express";

import { ICreateSubscriptionOrderUseCase } from "../../../application/interfaces/subscription/ICreateSubscriptionOrderUseCase";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

// ============================================
// CREATE SUBSCRIPTION ORDER CONTROLLER
// ============================================

export class CreateSubscriptionOrderController {
    constructor(
        private readonly _useCase:
            ICreateSubscriptionOrderUseCase,
    ) { }

    async handle(
        req: Request,

        res: Response,

        next: NextFunction,
    ): Promise<void> {
        try {
            if (!req.user) {
                throw new AppError(
                    "Unauthorized",

                    HttpStatusCode.UNAUTHORIZED,
                );
            }

            const planId: unknown =
                req.body?.planId;

            const expectedAmount: unknown =
                req.body?.expectedAmount;

            if (
                typeof planId !== "string" ||
                typeof expectedAmount !== "number"
            ) {
                throw new AppError(
                    "Invalid subscription checkout request",

                    HttpStatusCode.BAD_REQUEST,
                );
            }

            const result =
                await this._useCase.execute({
                    userId: req.user.userId,

                    planId,

                    expectedAmount,
                });

            res.status(HttpStatusCode.CREATED).json({
                success: true,

                message:
                    "Subscription payment order created successfully",

                data: result,
            });
        } catch (error) {
            next(error);
        }
    }
}