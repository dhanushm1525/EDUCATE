import {
    Request,
    Response,
    NextFunction,
} from "express";

import { IPurchaseCourseWithWalletUseCase } from "../../../application/interfaces/payment/IPurchaseCourseWithWalletUseCase";

import {
    walletCoursePurchaseParamsSchema,
    walletCoursePurchaseBodySchema,
} from "../../../shared/schema/payment/walletCoursePurchaseSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

import { AUTH_MESSAGES } from "../../../shared/messages/authMessages";

export class PurchaseCourseWithWalletController {
    constructor(
        private readonly _purchaseCourseWithWalletUseCase:
            IPurchaseCourseWithWalletUseCase,
    ) { }

    // ============================================
    // HANDLE WALLET COURSE PURCHASE
    // ============================================

    async handle(
        req: Request,

        res: Response,

        next: NextFunction,
    ): Promise<void> {
        try {
            // ============================================
            // VALIDATE AUTHENTICATION
            // ============================================

            if (!req.user) {
                throw new AppError(
                    AUTH_MESSAGES.AUTHENTICATION_REQUIRED,

                    HttpStatusCode.UNAUTHORIZED,
                );
            }

            // ============================================
            // VALIDATE REQUEST PARAMETERS
            // ============================================

            const { courseId } =
                walletCoursePurchaseParamsSchema.parse(
                    req.params,
                );

            // ============================================
            // VALIDATE REQUEST BODY
            // ============================================

            const {
                requestId,

                expectedAmount,

                couponCode,
            } = walletCoursePurchaseBodySchema.parse(
                req.body,
            );

            // ============================================
            // EXECUTE WALLET COURSE PURCHASE
            // ============================================

            const result =
                await this._purchaseCourseWithWalletUseCase.execute(
                    {
                        userId:
                            req.user.userId,

                        courseId,

                        requestId,

                        expectedAmount,

                        couponCode,
                    },
                );

            // ============================================
            // RETURN PURCHASE RESPONSE
            // ============================================

            const statusCode =
                result.alreadyCompleted
                    ? HttpStatusCode.OK
                    : HttpStatusCode.CREATED;

            res.status(statusCode).json({
                success: true,

                message:
                    result.alreadyCompleted
                        ? "Course purchase was already completed"
                        : "Course purchased successfully using wallet",

                data:
                    result,
            });
        } catch (error) {
            next(error);
        }
    }
}