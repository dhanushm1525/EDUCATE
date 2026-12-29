import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IPurchaseSubscriptionWithWalletUseCase } from "../../../application/interfaces/subscription/IPurchaseSubscriptionWithWalletUseCase";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

// ============================================
// PURCHASE SUBSCRIPTION WITH WALLET CONTROLLER
// ============================================

export class PurchaseSubscriptionWithWalletController {
    constructor(
        private readonly _useCase:
            IPurchaseSubscriptionWithWalletUseCase,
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
            // EXTRACT PURCHASE DATA
            // ============================================

            const planId: unknown =
                req.body?.planId;

            const requestId: unknown =
                req.body?.requestId;

            const expectedAmount: unknown =
                req.body?.expectedAmount;

            // ============================================
            // VALIDATE REQUEST DATA
            // ============================================

            if (
                typeof planId !== "string" ||
                typeof requestId !== "string" ||
                typeof expectedAmount !== "number"
            ) {
                throw new AppError(
                    "Invalid wallet subscription purchase request",

                    HttpStatusCode.BAD_REQUEST,
                );
            }

            // ============================================
            // PURCHASE SUBSCRIPTION
            // ============================================

            const result =
                await this._useCase.execute({
                    userId:
                        req.user.userId,

                    planId,

                    requestId,

                    expectedAmount,
                });

            // ============================================
            // RETURN COMPLETED PURCHASE
            // ============================================

            res.status(HttpStatusCode.OK).json({
                success: true,

                message: result.alreadyCompleted
                    ? "Subscription purchase already completed"
                    : "Subscription purchased successfully",

                data: result,
            });
        } catch (error) {
            next(error);
        }
    }
}